import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Blog Post Manager` : 'Blog Post Manager';
  }, [title]);
}
