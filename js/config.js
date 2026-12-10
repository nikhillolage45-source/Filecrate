/**
 * FileCrate Configuration & Monetization Settings
 * Edit this file to add your brand name, Ko-fi / Buy Me a Coffee URL,
 * and optional affiliate/partner recommendations.
 */
window.APP_CONFIG = {
  brandName: 'FileCrate',

  // Paste your Ko-fi, Buy Me a Coffee, or GitHub Sponsors URL here:
  supportUrl: 'https://ko-fi.com/',
  supportLabel: 'Buy Me a Coffee',

  // Optional affiliate/partner cards (set enabled: true and add your affiliate URLs)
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
    ]
  }
};
