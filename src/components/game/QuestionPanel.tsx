import type { Country, Mode } from '../../types';

export function QuestionPanel({
  mode,
  country,
  index,
  total,
}: {
  mode: Mode;
  country: Country;
  index: number;
  total: number;
}) {
  const content: Record<
    Mode,
    { title: string; heading: string; description: string }
  > = {
    locator: {
      title: 'Country Locator',
      heading: 'Locate and select',
      description: 'Rotate the globe and click the correct country.',
    },
    capital: {
      title: 'Capital Challenge',
      heading: 'What is the capital of',
      description: 'Choose the correct capital city.',
    },
    flag: {
      title: 'Flag Challenge',
      heading: 'Which flag belongs to',
      description: 'Identify the correct national flag.',
    },
    continent: {
      title: 'Continent Challenge',
      heading: 'Which continent is',
      description: 'Choose the continent where this country is located.',
    },
    neighbour: {
      title: 'Neighbour Challenge',
      heading: 'Which country borders',
      description: 'Select a neighbouring country.',
    },
    outline: {
      title: 'Country Outline',
      heading: 'Identify this country',
      description: 'Study the country outline and choose its name.',
    },
    speed: {
      title: 'Speed Run',
      heading: 'Beat the clock!',
      description: 'Answer as many geography questions as possible in 60 seconds.',
    },
    survival: {
      title: 'Survival Mode',
      heading: 'How long can you survive?',
      description: 'One incorrect answer ends your game.',
    },
    memory: {
      title: 'Memory Match',
      heading: 'Match the pairs',
      description: 'Match each country name with its national flag.',
    },
    distance: {
      title: 'Distance Challenge',
      heading: 'Test your world knowledge',
      description: 'Estimate the distance between two countries.',
    },
  };

  const current = content[mode];

  const isSpecialMode =
    mode === 'speed' ||
    mode === 'survival' ||
    mode === 'memory' ||
    mode === 'distance';

  return (
    <section className="question">
      <div className="eyebrow">
        {current.title.toUpperCase()}
        {' · '}
        {index + 1} / {total}
      </div>

      <h2>{current.heading}</h2>

      {!isSpecialMode && mode !== 'outline' && (
        <h1>{country.name}</h1>
      )}

      <p>{current.description}</p>
    </section>
  );
}