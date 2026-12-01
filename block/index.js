( function ( blocks, element, blockEditor, components, ServerSideRender, i18n ) {
	const el = element.createElement;
	const __ = i18n.__;
	const { useBlockProps, InspectorControls, BlockControls, RichText } = blockEditor;
	const { Placeholder, TextControl, Button, PanelBody, RangeControl, ToggleControl, ToolbarGroup, ToolbarButton } = components;

	// Post URLs, feed/update URNs and lnkd.in short links.
	const LINKEDIN_URL = /^\s*https?:\/\/(?:(?:www\.)?linkedin\.com\/(?:posts|feed\/update|embed\/feed\/update)\/|lnkd\.in\/)\S+\s*$/i;

	// Starting heights, cookie banner included. Long posts or posts with media need more.
	const DEFAULT_HEIGHT = { full: 600, compact: 520 };

	function Edit( { attributes, setAttributes, isSelected } ) {
		const [ draft, setDraft ] = element.useState( attributes.url );
		const [ editing, setEditing ] = element.useState( ! attributes.url );
		const blockProps = useBlockProps();
		const valid = LINKEDIN_URL.test( draft );

		if ( editing ) {
			return el(
				'div',
				blockProps,
				el(
					Placeholder,
					{
						icon: 'linkedin',
						label: __( 'LinkedIn URL', 'business-bloomer-post-embeds-for-linkedin' ),
						instructions: __( 'Paste a LinkedIn post URL or lnkd.in short link.', 'business-bloomer-post-embeds-for-linkedin' ),
					},
					el(
						'form',
						{
							style: { display: 'flex', gap: '8px', width: '100%' },
							onSubmit: ( e ) => {
								e.preventDefault();
								if ( valid ) {
									setAttributes( { url: draft.trim() } );
									setEditing( false );
								}
							},
						},
						el( 'div', { style: { flex: 1 } }, el( TextControl, {
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
							type: 'url',
							value: draft,
							placeholder: 'https://lnkd.in/…',
							onChange: setDraft,
							label: __( 'LinkedIn URL', 'business-bloomer-post-embeds-for-linkedin' ),
							hideLabelFromVision: true,
						} ) ),
						el( Button, { variant: 'primary', type: 'submit', disabled: ! valid, __next40pxDefaultSize: true }, __( 'Embed', 'business-bloomer-post-embeds-for-linkedin' ) )
					)
				)
			);
		}

		return el(
			element.Fragment,
			null,
			el( BlockControls, null, el( ToolbarGroup, null, el( ToolbarButton, {
				icon: 'edit',
				label: __( 'Edit URL', 'business-bloomer-post-embeds-for-linkedin' ),
				onClick: () => setEditing( true ),
			} ) ) ),
			el( InspectorControls, null, el( PanelBody, { title: __( 'Settings', 'business-bloomer-post-embeds-for-linkedin' ) }, el( ToggleControl, {
				__nextHasNoMarginBottom: true,
				label: __( 'Compact post', 'business-bloomer-post-embeds-for-linkedin' ),
				help: __( 'Show the first lines with a "…more" link, like LinkedIn\'s collapsed embed.', 'business-bloomer-post-embeds-for-linkedin' ),
				checked: attributes.compact,
				onChange: ( compact ) => {
					const update = { compact };
					// Only move the height if the user has not set their own.
					if ( attributes.height === DEFAULT_HEIGHT[ attributes.compact ? 'compact' : 'full' ] ) {
						update.height = DEFAULT_HEIGHT[ compact ? 'compact' : 'full' ];
					}
					setAttributes( update );
				},
			} ), el( RangeControl, {
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
				label: __( 'Height (px)', 'business-bloomer-post-embeds-for-linkedin' ),
				help: __( 'LinkedIn does not report a height, so set one that fits the post.', 'business-bloomer-post-embeds-for-linkedin' ),
				value: attributes.height,
				onChange: ( height ) => setAttributes( { height } ),
				min: 200,
				max: 2000,
				step: 10,
			} ) ) ),
			el(
				'div',
				blockProps,
				el(
					'div',
					{ style: { position: 'relative' } },
					// Caption is edited below with RichText, so keep it out of the server preview.
					el( ServerSideRender, { block: 'bbefl/linkedin-post', attributes: Object.assign( {}, attributes, { caption: '' } ) } ),
					// Lets a click select the block instead of being swallowed by the iframe.
					! isSelected && el( 'div', { style: { position: 'absolute', inset: 0 } } )
				),
				( isSelected || attributes.caption ) && el( RichText, {
					tagName: 'figcaption',
					className: 'wp-element-caption',
					placeholder: __( 'Add caption', 'business-bloomer-post-embeds-for-linkedin' ),
					value: attributes.caption,
					onChange: ( caption ) => setAttributes( { caption } ),
				} )
			)
		);
	}

	blocks.registerBlockType( 'bbefl/linkedin-post', {
		edit: Edit,
		save: () => null,
		transforms: {
			from: [
				{
					// Pasting a LinkedIn URL on its own line. Priority below core/embed's default 10 so we win.
					type: 'raw',
					priority: 5,
					isMatch: ( node ) => node.nodeName === 'P' && LINKEDIN_URL.test( node.textContent ),
					transform: ( node ) => blocks.createBlock( 'bbefl/linkedin-post', { url: node.textContent.trim() } ),
				},
				{
					type: 'block',
					blocks: [ 'core/embed' ],
					isMatch: ( { url } ) => LINKEDIN_URL.test( url || '' ),
					transform: ( { url } ) => blocks.createBlock( 'bbefl/linkedin-post', { url } ),
				},
			],
		},
	} );
} )( window.wp.blocks, window.wp.element, window.wp.blockEditor, window.wp.components, window.wp.serverSideRender, window.wp.i18n );
