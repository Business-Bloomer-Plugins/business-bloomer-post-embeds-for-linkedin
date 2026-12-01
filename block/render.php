<?php
/**
 * Front-end and editor-preview render for the LinkedIn Post block.
 *
 * @package Business_Bloomer_Post_Embeds_For_LinkedIn
 * @var array $attributes Block attributes.
 */

defined( 'ABSPATH' ) || exit;

$bbefl_url = isset( $attributes['url'] ) ? $attributes['url'] : '';
if ( '' === $bbefl_url ) {
	return;
}

$bbefl_urn = bbefl_get_urn( $bbefl_url );

if ( $bbefl_urn ) {
	$bbefl_html = bbefl_iframe(
		$bbefl_urn,
		isset( $attributes['height'] ) ? $attributes['height'] : 600,
		! empty( $attributes['compact'] )
	);
} else {
	// Not a resolvable post (deleted, private, or not a post URL): fall back to a link.
	$bbefl_html = sprintf( '<a href="%1$s">%2$s</a>', esc_url( $bbefl_url ), esc_html( $bbefl_url ) );
}

if ( ! empty( $attributes['caption'] ) ) {
	$bbefl_html .= '<figcaption class="wp-element-caption">' . wp_kses_post( $attributes['caption'] ) . '</figcaption>';
}

printf(
	'<figure %s>%s</figure>',
	wp_kses_data( get_block_wrapper_attributes( array( 'class' => 'wp-block-embed is-provider-linkedin' ) ) ),
	$bbefl_html // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- built from escaped parts above.
);
