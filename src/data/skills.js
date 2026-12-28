// Skills for the matchstick tray on the home page.
//
// This list is also the Person schema's `knowsAbout` (src/lib/structuredData.js),
// so every entry is a public claim rather than decoration. Ordered in runs, and
// `color` is the match head: one colour per group, explained by the key that
// SkillsBoard prints under the tray.
export const skillGroups = [
  { color: 'red', name: 'Web' },
  { color: 'blue', name: 'Languages' },
  { color: 'pink', name: 'Data and machine learning' },
  { color: 'green', name: 'Generative AI' },
];

export const skills = [
  { name: 'React', color: 'red' },
  { name: 'Next.js', color: 'red' },
  { name: 'Tailwind CSS', color: 'red' },
  { name: 'Node.js', color: 'red' },
  { name: 'UI / UX Design', color: 'red' },
  { name: 'JavaScript / TypeScript', color: 'blue' },
  { name: 'Python', color: 'blue' },
  { name: 'Machine Learning', color: 'pink' },
  { name: 'Deep Learning', color: 'pink' },
  { name: 'PyTorch', color: 'pink' },
  { name: 'TensorFlow', color: 'pink' },
  { name: 'scikit-learn', color: 'pink' },
  { name: 'pandas / NumPy', color: 'pink' },
  { name: 'Data Analysis', color: 'pink' },
  { name: 'Data Engineering', color: 'pink' },
  { name: 'Generative AI', color: 'green' },
  { name: 'LLM APIs', color: 'green' },
  { name: 'Prompt Engineering', color: 'green' },
  { name: 'RAG Pipelines', color: 'green' },
  { name: 'AI Agents', color: 'green' },
  { name: 'AI Development', color: 'green' },
  { name: 'Workflow Automation', color: 'green' },
];

export default skills;
