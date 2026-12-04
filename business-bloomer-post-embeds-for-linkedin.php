<?php
/**
 * Plugin Name:       Business Bloomer Post Embeds for LinkedIn
 * Plugin URI:        https://www.businessbloomer.com/
 * Description:       Embed LinkedIn posts with a block, or paste a LinkedIn post URL or lnkd.in short link on its own line.
 * Version:           1.0.1
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Author:            Business Bloomer
 * Author URI:        https://businessbloomer.com/
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       business-bloomer-post-embeds-for-linkedin
 *
 * @package Business_Bloomer_Post_Embeds_For_LinkedIn
 */

defined( 'ABSPATH' ) || exit;

add_action( 'init', 'bbefl_init' );

/**
 * Registers the block and the classic embed handler.
 *
 * The handler also powers the core Embed block, because the oEmbed proxy
 * falls back to registered embed handlers when no oEmbed provider matches.
 */
function bbefl_init() {
	register_block_type( __DIR__ . '/block' );
	wp_embed_register_handler(
		'bbefl_linkedin',
		'#https?://(?:(?:www\.)?linkedin\.com/(?:posts|feed/update|embed/feed/update)/|lnkd\.in/)\S+#i',
		'bbefl_embed_handler'
	);
}

/**
 * Embed handler callback.
 *
 * @param array  $matches Regex matches.
 * @param array  $attr    Embed attributes.
 * @param string $url     Original URL.
 * @param array  $rawattr Attributes as passed.
 * @return string|false Iframe HTML, or false to let WordPress fall back to a link.
 */
function bbefl_embed_handler( $matches, $attr, $url, $rawattr ) {
	$urn = bbefl_get_urn( $url );
	if ( ! $urn ) {
		return false;
	}
	$height = ! empty( $rawattr['height'] ) && absint( $rawattr['height'] ) ? absint( $rawattr['height'] ) : 600;
	return bbefl_iframe( $urn, $height );
}

/**
 * Turns any LinkedIn post URL (or lnkd.in short link) into its URN.
 *
 * @param string $url LinkedIn URL.
 * @return string URN like urn:li:share:123, or empty string.
 */
function bbefl_get_urn( $url ) {
	$url = trim( (string) $url );

	// Short links: one GET that reads the redirect target without following it, cached.
	if ( preg_match( '#^https?://lnkd\.in/\S+$#i', $url ) ) {
		$key = 'bbefl_' . md5( $url );
		$urn = get_transient( $key );
		if ( false === $urn ) {
			$response = wp_safe_remote_get(
				$url,
				array(
					'redirection' => 0,
					'timeout'     => 5,
				)
			);
			$target   = '';
			if ( ! is_wp_error( $response ) ) {
				$target = (string) wp_remote_retrieve_header( $response, 'location' );
				if ( '' === $target ) {
					// Interstitial page instead of a redirect: the target is in the body.
					$target = wp_remote_retrieve_body( $response );
				}
			}
			$urn = bbefl_parse_urn( $target );
			set_transient( $key, $urn, $urn ? MONTH_IN_SECONDS : HOUR_IN_SECONDS );
		}
		return $urn;
	}

	return bbefl_parse_urn( $url );
}

/**
 * Extracts a post URN from a full LinkedIn URL or a chunk of HTML.
 *
 * Handles /feed/update/urn:li:TYPE:ID and /posts/user_slug-TYPE-ID-xxxx.
 *
 * @param string $text URL or HTML.
 * @return string URN or empty string.
 */
function bbefl_parse_urn( $text ) {
	$text  = rawurldecode( (string) $text );
	$types = array(
		'share'    => 'share',
		'ugcpost'  => 'ugcPost',
		'activity' => 'activity',
	);
	if ( preg_match( '#urn:li:(share|ugcPost|activity):(\d+)#i', $text, $m )
		|| preg_match( '#linkedin\.com/posts/\S*-(share|ugcPost|activity)-(\d{10,})#i', $text, $m ) ) {
		return 'urn:li:' . $types[ strtolower( $m[1] ) ] . ':' . $m[2];
	}
	return '';
}

/**
 * Builds the LinkedIn iframe.
 *
 * @param string $urn     Post URN.
 * @param int    $height  Iframe height in px (LinkedIn does not report one).
 * @param bool   $compact True for LinkedIn's collapsed view (first lines + "...more").
 * @return string
 */
function bbefl_iframe( $urn, $height = 600, $compact = false ) {
	$src = 'https://www.linkedin.com/embed/feed/update/' . $urn . ( $compact ? '?collapsed=1' : '' );
	return sprintf(
		'<iframe src="%s" width="504" height="%d" style="max-width:100%%;border:0" loading="lazy" allowfullscreen title="%s"></iframe>',
		esc_url( $src ),
		absint( $height ),
		esc_attr__( 'Embedded LinkedIn post', 'business-bloomer-post-embeds-for-linkedin' )
	);
}
