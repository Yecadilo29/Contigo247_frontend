import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  { ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'next-env.d.ts'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'react/no-danger': 'error', // dangerouslySetInnerHTML is the main XSS vector in React
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
];
