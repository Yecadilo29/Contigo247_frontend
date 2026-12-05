import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from '@/components/ui/pagination';

describe('Pagination', () => {
  it('renders nothing when there is a single page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onPageChange={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows every page button for a small page count and marks the current one', () => {
    render(<Pagination page={2} totalPages={5} onPageChange={vi.fn()} />);
    for (const n of [1, 2, 3, 4, 5]) expect(screen.getByLabelText(`Página ${n}`)).toBeDefined();
    expect(screen.getByLabelText('Página 2').getAttribute('aria-current')).toBe('page');
  });

  it('calls onPageChange with the clicked page, previous and next', () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={5} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByLabelText('Página 4'));
    fireEvent.click(screen.getByLabelText('Página anterior'));
    fireEvent.click(screen.getByLabelText('Página siguiente'));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 4);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(3, 3);
  });

  it('disables Previous on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination page={1} totalPages={5} onPageChange={vi.fn()} />);
    expect((screen.getByLabelText('Página anterior') as HTMLButtonElement).disabled).toBe(true);
    rerender(<Pagination page={5} totalPages={5} onPageChange={vi.fn()} />);
    expect((screen.getByLabelText('Página siguiente') as HTMLButtonElement).disabled).toBe(true);
  });

  it('collapses long ranges with an ellipsis', () => {
    render(<Pagination page={8} totalPages={20} onPageChange={vi.fn()} />);
    expect(screen.getAllByText('…').length).toBe(2);
    expect(screen.getByLabelText('Página 20')).toBeDefined();
  });

  it('shows the result summary when total is given', () => {
    render(<Pagination page={2} totalPages={3} total={25} limit={10} onPageChange={vi.fn()} />);
    expect(screen.getByText(/11–20 de 25 resultados/)).toBeDefined();
  });
});
