<?php
/**
 * Template Name: Transcription Service
 *
 * Service page for the transcription offer (HO-089 §6). Static content, no JavaScript:
 * enquiries go to the existing contact form (?service=transcription) or to WhatsApp.
 *
 * Copy limits (HO-089 §6): "human-checked", never "100% accurate" or "certified"; the audio is
 * transcribed on our own server, but never claim "no outside AI", because an AI writing assistant
 * may be used on the transcript text. The privacy page (HO-090) must say the same.
 *
 * @package Malachy_Portfolio
 */

get_header();

// Carry campaign parameters through to the contact form. Untrusted input: same character
// allowlist and length cap as readAttribution() in business-checkup.js.
$malachy_transcribe_args = array( 'service' => 'transcription' );
foreach ( array( 'utm_source', 'utm_campaign' ) as $malachy_utm_key ) {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only link parameters.
	$malachy_utm_raw = isset( $_GET[ $malachy_utm_key ] ) ? wp_unslash( $_GET[ $malachy_utm_key ] ) : '';
	if ( ! is_string( $malachy_utm_raw ) ) {
		continue;
	}
	$malachy_utm_value = substr( preg_replace( '/[^A-Za-z0-9._-]/', '', $malachy_utm_raw ), 0, 64 );
	if ( '' !== $malachy_utm_value ) {
		$malachy_transcribe_args[ $malachy_utm_key ] = $malachy_utm_value;
	}
}
$malachy_quote_url = home_url( '/?' . http_build_query( $malachy_transcribe_args ) . '#contact' );

$malachy_transcribe_number = preg_replace( '/[^0-9]/', '', (string) get_option( 'malachy_whatsapp', '2348164162816' ) );
$malachy_transcribe_wa     = $malachy_transcribe_number
	? 'https://wa.me/' . $malachy_transcribe_number . '?text=' . rawurlencode( "TRANSCRIBE: Hi Malachy, I have a recording I'd like turned into a document." )
	: '';

$malachy_offers = array(
	array(
		'title'  => __( 'Recording to Document', 'malachy-portfolio' ),
		'text'   => __( 'A clean, readable transcript of your sermon, interview, talk or voice note.', 'malachy-portfolio' ),
		'points' => array(
			__( 'Word document, plus a plain text copy', 'malachy-portfolio' ),
			__( 'Checked by a person against the recording', 'malachy-portfolio' ),
			__( 'Timestamps or an SRT caption file if you need them', 'malachy-portfolio' ),
		),
	),
	array(
		'title'  => __( 'Story to Book Foundation', 'malachy-portfolio' ),
		'text'   => __( 'Your testimony or life story, shaped into chapters you can build a book from.', 'malachy-portfolio' ),
		'points' => array(
			__( 'Everything in Recording to Document', 'malachy-portfolio' ),
			__( 'A narrative that keeps your own voice, split into chapters', 'malachy-portfolio' ),
			__( 'A review document with questions for you, so names and details are right', 'malachy-portfolio' ),
		),
	),
);

$malachy_steps = array(
	array( __( 'Send it', 'malachy-portfolio' ), __( 'Share a link or send the file. On WhatsApp, send it as a Document so the sound quality is kept.', 'malachy-portfolio' ) ),
	array( __( 'Agree it', 'malachy-portfolio' ), __( 'I listen to a sample, then confirm the format, the price and the delivery date before any work starts.', 'malachy-portfolio' ) ),
	array( __( 'Check it', 'malachy-portfolio' ), __( 'I transcribe the recording and listen again to the unclear parts. You confirm names and local words.', 'malachy-portfolio' ) ),
	array( __( 'Receive it', 'malachy-portfolio' ), __( 'You get your finished files, with one round of corrections included.', 'malachy-portfolio' ) ),
);

$malachy_faqs = array(
	array( __( 'How long does it take?', 'malachy-portfolio' ), __( 'Usually 3–5 working days, depending on the length and sound quality. You get a date with your quote.', 'malachy-portfolio' ) ),
	array( __( 'What does it cost?', 'malachy-portfolio' ), __( 'Price on quote. It depends on the length, the sound quality, how many people speak and which option you choose.', 'malachy-portfolio' ) ),
	array( __( 'Which accents and languages do you work with?', 'malachy-portfolio' ), __( 'English only for now, tested on West African English. Not sure about your recording? Send a short sample and I will tell you honestly.', 'malachy-portfolio' ) ),
	array( __( 'What if a word cannot be made out?', 'malachy-portfolio' ), __( 'I mark it and ask you. I never guess or fill the gap with invented words.', 'malachy-portfolio' ) ),
	array( __( 'What happens to my recording?', 'malachy-portfolio' ), __( 'The audio is transcribed on a server I manage and deleted 30 days after delivery. I may use an AI writing assistant on the transcript text. If you would rather I did not, tell me before we start.', 'malachy-portfolio' ) ),
	array( __( 'Can you transcribe any recording?', 'malachy-portfolio' ), __( 'Only recordings you own or have permission to use. If other people speak in it, please make sure they know.', 'malachy-portfolio' ) ),
);
?>
<div id="transcription" class="transcribe-page">
	<div class="container-x">
		<header class="transcribe-head">
			<p class="section-label"><span><?php esc_html_e( 'Transcription service', 'malachy-portfolio' ); ?></span></p>
			<h1 class="transcribe-title"><?php esc_html_e( 'Your voice. Your story.', 'malachy-portfolio' ); ?> <em><?php esc_html_e( 'In writing.', 'malachy-portfolio' ); ?></em></h1>
			<p class="transcribe-lede"><?php esc_html_e( 'Send me your recording and get back a document you can read, share or build a book from. Every transcript is checked by a person, not just a machine.', 'malachy-portfolio' ); ?></p>
			<div class="transcribe-actions">
				<a class="transcribe-btn transcribe-btn-primary" data-transcribe-quote href="<?php echo esc_url( $malachy_quote_url ); ?>"><?php esc_html_e( 'Get a quote', 'malachy-portfolio' ); ?></a>
				<?php if ( $malachy_transcribe_wa ) : ?>
					<a class="transcribe-btn transcribe-btn-secondary" data-transcribe-whatsapp href="<?php echo esc_url( $malachy_transcribe_wa ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Ask on WhatsApp', 'malachy-portfolio' ); ?></a>
				<?php endif; ?>
			</div>
			<p class="transcribe-note"><?php esc_html_e( 'Price on quote. Usually ready in 3–5 working days.', 'malachy-portfolio' ); ?></p>
		</header>

		<section class="transcribe-section" aria-labelledby="transcribe-offers">
			<h2 id="transcribe-offers"><?php esc_html_e( 'Two ways I can help', 'malachy-portfolio' ); ?></h2>
			<div class="transcribe-offers">
				<?php foreach ( $malachy_offers as $malachy_offer ) : ?>
					<article class="transcribe-offer">
						<h3><?php echo esc_html( $malachy_offer['title'] ); ?></h3>
						<p><?php echo esc_html( $malachy_offer['text'] ); ?></p>
						<ul>
							<?php foreach ( $malachy_offer['points'] as $malachy_point ) : ?>
								<li><?php echo esc_html( $malachy_point ); ?></li>
							<?php endforeach; ?>
						</ul>
					</article>
				<?php endforeach; ?>
			</div>
		</section>

		<section class="transcribe-section" aria-labelledby="transcribe-steps">
			<h2 id="transcribe-steps"><?php esc_html_e( 'How it works', 'malachy-portfolio' ); ?></h2>
			<ol class="transcribe-steps">
				<?php foreach ( $malachy_steps as $malachy_step ) : ?>
					<li>
						<h3><?php echo esc_html( $malachy_step[0] ); ?></h3>
						<p><?php echo esc_html( $malachy_step[1] ); ?></p>
					</li>
				<?php endforeach; ?>
			</ol>
		</section>

		<section class="transcribe-section" aria-labelledby="transcribe-why">
			<h2 id="transcribe-why"><?php esc_html_e( 'Why not just use an app?', 'malachy-portfolio' ); ?></h2>
			<p class="transcribe-why"><?php esc_html_e( 'Automatic captions often trip over accents, names and local words. A single wrong word can change your story. I listen to the doubtful parts myself, ask you about anything unclear, and nothing is final until you have approved it.', 'malachy-portfolio' ); ?></p>
		</section>

		<section class="transcribe-section" aria-labelledby="transcribe-faq">
			<h2 id="transcribe-faq"><?php esc_html_e( 'Questions people ask', 'malachy-portfolio' ); ?></h2>
			<dl class="transcribe-faq">
				<?php foreach ( $malachy_faqs as $malachy_faq ) : ?>
					<div>
						<dt><?php echo esc_html( $malachy_faq[0] ); ?></dt>
						<dd><?php echo esc_html( $malachy_faq[1] ); ?></dd>
					</div>
				<?php endforeach; ?>
			</dl>
		</section>

		<section class="transcribe-section transcribe-close" aria-labelledby="transcribe-close">
			<h2 id="transcribe-close"><?php esc_html_e( 'Have a recording waiting?', 'malachy-portfolio' ); ?></h2>
			<p><?php esc_html_e( 'Tell me roughly how long it is, who is speaking and what you want back.', 'malachy-portfolio' ); ?></p>
			<div class="transcribe-actions">
				<a class="transcribe-btn transcribe-btn-primary" data-transcribe-quote href="<?php echo esc_url( $malachy_quote_url ); ?>"><?php esc_html_e( 'Get a quote', 'malachy-portfolio' ); ?></a>
				<?php if ( $malachy_transcribe_wa ) : ?>
					<a class="transcribe-btn transcribe-btn-secondary" data-transcribe-whatsapp href="<?php echo esc_url( $malachy_transcribe_wa ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Ask on WhatsApp', 'malachy-portfolio' ); ?></a>
				<?php endif; ?>
			</div>
		</section>
	</div>
</div>
<?php
get_footer();
