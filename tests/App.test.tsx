import React from 'react';
import { act, render } from '@testing-library/react';
import App from '../src/App';

test('renders without crashing', async () => {
  const { baseElement, unmount } = render(<App />);
  expect(baseElement).toBeDefined();
  // Ionic runs some set-up from a timer after the app mounts. Let it finish
  // here, otherwise it fires after the test environment is gone and Vitest
  // reports "window is not defined".
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
  });
  unmount();
});
