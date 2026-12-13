import type { Mode } from '../../types';

export function AnswerOptions({
  options,
  mode,
  onPick,
  answer,
  disabled,
}: {
  options: string[];
  mode: Mode;
  onPick: (value: string) => void;
  answer?: string;
  disabled: boolean;
}) {
  const isFlagMode = mode === 'flag';

  return (
    <div className={isFlagMode ? 'answers flags' : 'answers'}>
      {options.map(option => (
        <button
          key={option}
          disabled={disabled}
          onClick={() => onPick(option)}
          className={
            answer
              ? option === answer
                ? 'right'
                : 'wrong'
              : ''
          }
        >
          {isFlagMode ? (
            <>
              <img
                src={`https://flagcdn.com/w160/${option}.png`}
                alt={`${option.toUpperCase()} national flag`}
              />
              <small>{option.toUpperCase()}</small>
            </>
          ) : (
            option
          )}
        </button>
      ))}
    </div>
  );
}