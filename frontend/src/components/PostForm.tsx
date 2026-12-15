import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { FieldErrors, PostInput } from '../types';
import { POST_LIMITS, hasErrors, validatePost } from '../utils/validation';
import { FormField } from './FormField';

interface PostFormProps {
  initialValues?: PostInput;
  submitLabel: string;
  onSubmit: (values: PostInput) => Promise<void>;
  onCancel: () => void;
}

const EMPTY: PostInput = { title: '', content: '' };

export function PostForm({ initialValues = EMPTY, submitLabel, onSubmit, onCancel }: PostFormProps) {
  const [values, setValues] = useState<PostInput>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: keyof PostInput) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    // clear the error for a field as soon as the user starts fixing it
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const clientErrors = validatePost(values);
    if (hasErrors(clientErrors)) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ title: values.title.trim(), content: values.content.trim() });
    } catch (err) {
      if (err instanceof ApiError && hasErrors(err.fieldErrors)) {
        setErrors(err.fieldErrors);
      } else {
        setFormError(err instanceof Error ? err.message : 'Something went wrong');
      }
      setSubmitting(false);
    }
  };

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      {formError && (
        <div className="alert alert--error" role="alert">
          {formError}
        </div>
      )}

      <FormField
        id="title"
        label="Title"
        error={errors.title}
        hint={`${values.title.trim().length}/${POST_LIMITS.titleMax}`}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            value={values.title}
            maxLength={POST_LIMITS.titleMax + 20}
            placeholder="Give your post a title"
            onChange={(e) => handleChange('title')(e.target.value)}
            autoFocus
          />
        )}
      </FormField>

      <FormField
        id="content"
        label="Content"
        error={errors.content}
        hint={`${values.content.trim().length.toLocaleString()}/${POST_LIMITS.contentMax.toLocaleString()}`}
      >
        {(props) => (
          <textarea
            {...props}
            rows={14}
            value={values.content}
            placeholder="Write something worth reading…"
            onChange={(e) => handleChange('content')(e.target.value)}
          />
        )}
      </FormField>

      <div className="form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
