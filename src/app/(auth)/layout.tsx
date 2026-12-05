import { HeartHandshake } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-blue-600 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
            <HeartHandshake size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold">CONTIGO 24/7</span>
        </div>

        <div className="flex flex-col gap-6">
          <h2 className="text-4xl font-bold leading-tight">
            Navegación en salud a tu lado, siempre.
          </h2>
          <p className="text-lg text-blue-100">
            Acompañamiento personalizado para gestionar tu salud y la de tu familia en Colombia.
          </p>
          <div className="flex flex-col gap-3">
            {[
              'Solicitudes de autorización y trámites',
              'Gestión de citas médicas',
              'Documentos y resultados organizados',
              'Asesores expertos disponibles',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3">
                <div className="h-2 w-2 rounded-full bg-blue-300" />
                <span className="text-blue-100">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-blue-200">
          © {new Date().getFullYear()} CONTIGO 24/7. Todos los derechos reservados.
        </p>
      </div>

      {/* Right — Form */}
      <div className="flex flex-1 items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-3 justify-center mb-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <HeartHandshake size={18} className="text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900">CONTIGO 24/7</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
