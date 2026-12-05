import {
  runMonteCarlo,
  type MonteCarloInput,
  type MonteCarloResult,
} from '../lib/math/montecarlo';

export interface MonteCarloWorkerRequest {
  id: number;
  input: MonteCarloInput;
}

export interface MonteCarloWorkerResponse {
  id: number;
  result: MonteCarloResult;
  elapsedMs: number;
}

self.onmessage = (event: MessageEvent<MonteCarloWorkerRequest>) => {
  const { id, input } = event.data;
  const start = performance.now();
  const result = runMonteCarlo(input);
  const elapsedMs = performance.now() - start;

  const response: MonteCarloWorkerResponse = {
    id,
    result,
    elapsedMs,
  };
  self.postMessage(response);
};
