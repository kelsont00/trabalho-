import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import WorkspaceView from './WorkspaceView';

describe('workspace task continuity', () => {
  it('finishes a pending image task after leaving the images tab and retains its result', async () => {
    let complete: ((result: string) => void) | undefined;
    const request = new Promise<string>((resolve) => { complete = resolve; });
    function ImageTask() {
      const [result, setResult] = useState('');
      return <><button onClick={async () => setResult(await request)}>Generate</button><output data-testid="image-result">{result}</output></>;
    }
    const { rerender } = render(<WorkspaceView active><ImageTask /></WorkspaceView>);
    fireEvent.click(screen.getByText('Generate'));
    rerender(<WorkspaceView active={false}><ImageTask /></WorkspaceView>);
    await act(async () => { complete?.('completed-image.png'); await request; });
    rerender(<WorkspaceView active><ImageTask /></WorkspaceView>);
    expect(screen.getByTestId('image-result')).toHaveTextContent('completed-image.png');
  });
});