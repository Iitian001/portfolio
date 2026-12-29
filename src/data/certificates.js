// The certificates section, and described to crawlers as the
// `hasCredential` list on the Person schema in src/lib/structuredData.js.
//
// `url` is the public credential page. Entries without one render no Verify
// link rather than a link that opens a blank tab — and are left out of the
// structured data, since an unverifiable credential is not worth asserting.
export const certificates = [
  {
    title: 'Data Analytics Foundations',
    issuer: 'DeepLearning.AI',
    url: 'https://learn.deeplearning.ai/certificates/2272a4ee-5c3e-4b27-95fd-b7bd70b0bd27',
  },
  {
    title: 'Fast Prototyping of GenAI Apps',
    issuer: 'DeepLearning.AI',
    url: 'https://learn.deeplearning.ai/certificates/907381d1-8616-4b35-9eac-d588876d0d19',
  },
  {
    title: 'AI Engineer for Data Scientists',
    issuer: 'DataCamp',
  },
  {
    title: 'Data Engineer',
    issuer: 'DataCamp',
  },
  {
    title: 'Machine Learning',
    issuer: 'Coursera',
  },
];

export default certificates;
