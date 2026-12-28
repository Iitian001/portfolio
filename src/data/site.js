// Single source of truth for identity/contact details that appear in several places.
// Changing an address here updates every page that renders it.
export const site = {
  name: 'Shreyash',
  fullName: 'Shreyash Mishra',
  // Printed on the hero label. The font file holds only these glyphs: change
  // NAME_HI in scripts/build-fonts.py too, and re-run it.
  nameHi: 'श्रेयश मिश्रा',
  role: 'Full Stack Developer & AI Engineer',
  email: 'hello@shreyashmishra.in',
  location: 'India',
  url: 'https://shreyashmishra.in',
  github: 'https://github.com/Iitian001',
  linkedin: 'https://www.linkedin.com/in/shreyashautomation',
  // Public web3forms access key — safe to ship client-side; it only permits
  // submissions to the form owner's inbox.
  web3formsKey: '32325e99-d553-4bad-a24a-50f938ffbd0c',
};

export default site;
