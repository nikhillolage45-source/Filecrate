/**
 * FileCrate Configuration & Monetization Settings
 * Edit this file to add your brand name, Ko-fi / Razorpay / Gumroad tip URL,
 * and optional affiliate/partner recommendations.
 */
window.APP_CONFIG = {
  brandName: 'FileCrate',

  // Paste your Ko-fi, Buy Me a Coffee, Razorpay Payment Page, or Gumroad URL here:
  supportUrl: 'https://ko-fi.com/nikhillolage',
  supportLabel: 'Buy Me a Coffee',

  // Optional affiliate/partner cards (set enabled: true and add your real affiliate URLs)
  partners: {
    enabled: false,
    items: [
      {
        tag: 'Recommended e-Sign',
        title: 'Need legally binding e-signatures?',
        description: 'Send contracts for audit-trailed signing in seconds.',
        cta: 'Try Partner Tool →',
        url: 'https://example.com/?ref=filecrate'
      },
      {
        tag: 'Encrypted Storage',
        title: 'Zero-Knowledge Cloud Backup',
        description: 'Store sensitive tax & legal PDFs with end-to-end encryption.',
        cta: 'Explore Storage →',
        url: 'https://example.com/?ref=filecrate'
      },
      {
        tag: 'Privacy Essential',
        title: 'Protect Your Connection',
        description: 'Browse safely on public Wi-Fi with a trusted no-logs VPN.',
        cta: 'Learn More →',
        url: 'https://example.com/?ref=filecrate'
      }
    ],
    // Contextual recommendations shown right inside the download result banner per tool
    byTool: {
      sign: {
        tag: 'Legally Binding e-Sign',
        text: 'Need court-admissible audit trails & multi-party signing?',
        cta: 'Try Recommended e-Sign →',
        url: 'https://example.com/?ref=filecrate-sign'
      },
      redact: {
        tag: 'Encrypted Vault',
        text: 'Need zero-knowledge cloud backup for redacted legal files?',
        cta: 'Explore Encrypted Drive →',
        url: 'https://example.com/?ref=filecrate-redact'
      },
      'strip-metadata': {
        tag: 'Privacy Essential',
        text: 'Protect sensitive files on public Wi-Fi with a no-logs VPN.',
        cta: 'Learn More →',
        url: 'https://example.com/?ref=filecrate-privacy'
      },
      'img-exif': {
        tag: 'Encrypted Photo Vault',
        text: 'Back up private photos with end-to-end encryption.',
        cta: 'Explore Storage →',
        url: 'https://example.com/?ref=filecrate-exif'
      },
      'exam-photo': {
        tag: 'Resume & Career Kit',
        text: 'Applying for jobs or exams? Check ATS-friendly resume builders.',
        cta: 'Explore Templates →',
        url: 'https://example.com/?ref=filecrate-exam'
      },
      'invoice-generator': {
        tag: 'Accounting & Payments',
        text: 'Automate recurring billing and client payments.',
        cta: 'Explore Business Tools →',
        url: 'https://example.com/?ref=filecrate-invoice'
      }
    }
  },

  // Cookie-free aggregate analytics (set provider to 'cloudflare' or 'goatcounter' with your free token/code)
  analytics: {
    provider: 'none', // 'cloudflare' | 'goatcounter' | 'none'
    cloudflareToken: '',
    goatcounterCode: ''
  }
};
