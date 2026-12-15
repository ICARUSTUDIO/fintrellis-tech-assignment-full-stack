import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { PostForm } from './PostForm';

function setup(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  const user = userEvent.setup();
  render(<PostForm submitLabel="Publish" onSubmit={onSubmit} onCancel={vi.fn()} />);
  return { user, onSubmit };
}

describe('PostForm', () => {
  it('shows validation errors and does not submit an empty form', async () => {
    const { user, onSubmit } = setup();

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Content is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values when the form is valid', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText('Title'), '  My post  ');
    await user.type(screen.getByLabelText('Content'), 'Long enough content here');
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'My post',
      content: 'Long enough content here',
    });
  });

  it('clears a field error once the user edits that field', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await user.type(screen.getByLabelText('Title'), 'H');

    expect(screen.queryByText('Title is required')).not.toBeInTheDocument();
    expect(screen.getByText('Content is required')).toBeInTheDocument();
  });

  it('shows field errors returned by the API', async () => {
    const apiError = new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed', {
      title: 'Title is already taken, apparently',
    });
    const { user } = setup(vi.fn().mockRejectedValue(apiError));

    await user.type(screen.getByLabelText('Title'), 'Valid title');
    await user.type(screen.getByLabelText('Content'), 'Valid content as well');
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Title is already taken, apparently')).toBeInTheDocument();
  });

  it('shows a general error when the request fails for another reason', async () => {
    const { user } = setup(vi.fn().mockRejectedValue(new Error('Could not reach the server')));

    await user.type(screen.getByLabelText('Title'), 'Valid title');
    await user.type(screen.getByLabelText('Content'), 'Valid content as well');
    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server');
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
  });
});
