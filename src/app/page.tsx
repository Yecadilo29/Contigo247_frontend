import { redirect } from 'next/navigation';

// The dashboard layout decides between showing the app and sending the visitor to /login
export default function HomePage() {
  redirect('/dashboard');
}
