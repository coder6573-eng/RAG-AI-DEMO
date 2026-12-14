import type { AgentSettings, Conversation, Source } from './types';

export const defaultSettings: AgentSettings = {
  systemPrompt:
    'You are Axiom, an enthusiastic science guide. Explain complex ideas clearly, use relatable analogies, ground claims in the provided sources, and cite evidence. Encourage curiosity and safe, hands-on learning.',
  responseStyle: 'Balanced',
  creativity: 0.4,
  webSearch: true,
  documentSearch: true,
  citations: true,
};

export const initialSources: Source[] = [
  {
    id: 'source-exhibition',
    name: 'Science exhibition brief.pdf',
    size: '1.8 MB',
    kind: 'PDF',
    enabled: true,
  },
  {
    id: 'source-renewable',
    name: 'Renewable energy notes.docx',
    size: '840 KB',
    kind: 'DOCX',
    enabled: true,
  },
];

export const initialConversations: Conversation[] = [
  {
    id: 'rainbows',
    title: 'The physics of rainbows',
    group: 'Today',
    messages: [
      {
        id: 'rainbow-user',
        role: 'user',
        content: 'Why does a rainbow appear after it rains?',
      },
      {
        id: 'rainbow-assistant',
        role: 'assistant',
        content:
          'A rainbow appears when sunlight is refracted, reflected, and dispersed inside tiny water droplets. Each wavelength bends by a slightly different amount, spreading white light into its familiar spectrum of colours.',
        bullets: [
          'Refraction bends the light as it enters and leaves each droplet.',
          'Reflection sends the light back toward the observer inside the droplet.',
          'Dispersion separates the wavelengths, revealing different colours.',
        ],
        citations: [
          {
            title: 'How rainbows form',
            publisher: 'Met Office',
            url: 'https://www.metoffice.gov.uk/weather/learn-about/weather/optical-effects/rainbows',
          },
          {
            title: 'Dispersion of light',
            publisher: 'OpenStax',
            url: 'https://openstax.org/books/university-physics-volume-3/pages/3-4-dispersion',
          },
        ],
      },
    ],
  },
  {
    id: 'vaccines',
    title: 'How vaccines train immunity',
    group: 'Today',
    messages: [
      {
        id: 'vaccine-user',
        role: 'user',
        content: 'Can you explain how vaccines train our immune system?',
      },
      {
        id: 'vaccine-assistant',
        role: 'assistant',
        content:
          'Vaccines give your immune system a safe preview of a pathogen’s identifying features, called antigens. This helps immune cells practise a response without you having to experience the full disease.',
        bullets: [
          'B cells learn to produce antibodies that recognise the antigen.',
          'Memory cells retain that recognition for a faster future response.',
          'If the real pathogen appears later, the immune system can act more quickly.',
        ],
        citations: [
          {
            title: 'How vaccines work',
            publisher: 'World Health Organization',
            url: 'https://www.who.int/news-room/feature-stories/detail/how-do-vaccines-work',
          },
        ],
      },
    ],
  },
  {
    id: 'quantum',
    title: 'Quantum entanglement, simply',
    group: 'Previous 7 days',
    messages: [
      {
        id: 'quantum-user',
        role: 'user',
        content: 'Explain quantum entanglement without complicated maths.',
      },
      {
        id: 'quantum-assistant',
        role: 'assistant',
        content:
          'Entanglement means two quantum particles share one linked state, so their measurement results can be correlated much more strongly than everyday objects. The important part is that we must describe the pair together, not as two completely independent particles.',
        bullets: [
          'Measuring one particle reveals information about the shared quantum state.',
          'The correlations survive even when the particles are far apart.',
          'Entanglement cannot be used to send information faster than light.',
        ],
        citations: [
          {
            title: 'What is quantum entanglement?',
            publisher: 'Caltech Science Exchange',
            url: 'https://scienceexchange.caltech.edu/topics/quantum-science-explained/entanglement',
          },
        ],
      },
    ],
  },
];
