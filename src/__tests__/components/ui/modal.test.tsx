import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '@/components/ui/modal';

describe('Modal', () => {
  it('renders nothing when open is false', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal open={false} onClose={onClose} title="Test">
        <p>Contenido</p>
      </Modal>,
    );
    expect(container.firstChild).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('renders title and children when open is true', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Mi Modal">
        <p>Contenido del modal</p>
      </Modal>,
    );
    expect(screen.getByText('Mi Modal')).toBeDefined();
    expect(screen.getByText('Contenido del modal')).toBeDefined();
  });

  it('calls onClose when clicking the backdrop', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </Modal>,
    );
    // The overlay is the aria-hidden layer behind the panel
    const backdrop = document.querySelector('[role="dialog"] > [aria-hidden="true"]');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when pressing Escape key', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test">
        <p>Content</p>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('renders footer when provided', () => {
    const onClose = vi.fn();
    render(
      <Modal
        open={true}
        onClose={onClose}
        title="Test"
        footer={<button>Confirmar</button>}
      >
        <p>Content</p>
      </Modal>,
    );
    expect(screen.getByText('Confirmar')).toBeDefined();
  });

  it('renders description when provided', () => {
    const onClose = vi.fn();
    render(
      <Modal open={true} onClose={onClose} title="Test" description="Una descripción útil">
        <p>Content</p>
      </Modal>,
    );
    expect(screen.getByText('Una descripción útil')).toBeDefined();
  });

  it('exposes dialog semantics and restores page scrolling when closed', () => {
    const { rerender } = render(
      <Modal open={true} onClose={vi.fn()} title="Accesible">
        <p>x</p>
      </Modal>,
    );
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute('aria-modal')).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    rerender(
      <Modal open={false} onClose={vi.fn()} title="Accesible">
        <p>x</p>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('');
  });
});
