// Single source of truth for identity/contact details that appear in several places.
// Changing an address here updates every page that renders it.
export const site = {
  name: 'Shreyash',
  fullName: 'Shreyash Mishra',
  role: 'Full Stack Developer & AI Engineer',
  email: 'hello@shreyashmishra.in',
  location: 'India',
  url: 'https://shreyashmishra.in',
  github: 'https://github.com/Iitian001',
  linkedin: 'https://www.linkedin.com/in/shreyashautomation',
  // The hero portrait, and the Person schema's image. `portraitSmall` is the
  // same photograph at phone width; both are 2:3.
  portrait: '/portrait.webp',
  portraitSmall: '/portrait-560.webp',
  // Public web3forms access key — safe to ship client-side; it only permits
  // submissions to the form owner's inbox.
  web3formsKey: '32325e99-d553-4bad-a24a-50f938ffbd0c',
};

export default site;
