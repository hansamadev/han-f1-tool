

export function calculatePosition(userTotalTime: number, sortedCompetitors: number[]): number {
  let position = 1;
  for (let i = 0; i < sortedCompetitors.length; i++) {
    if (userTotalTime > sortedCompetitors[i]) {
      position++;
    } else {
      break;
    }
  }
  return position;
}


