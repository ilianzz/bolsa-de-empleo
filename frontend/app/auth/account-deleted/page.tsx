import React from 'react';
import Link from 'next/link';

const AccountDeletedPage = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <div className="p-10 bg-white rounded-lg shadow-xl text-center">
        <h1 className="text-2xl font-bold text-red-600 mb-4">Cuenta Eliminada</h1>
        <p className="text-gray-700 mb-6">
          Tu cuenta ha sido eliminada del sistema. Ya no podrás acceder a tu perfil ni a los servicios asociados.
        </p>
        <p className="text-gray-600 text-sm mb-8">
          Si crees que esto es un error o deseas realizar alguna consulta, por favor, ponte en contacto con el administrador del sistema.
        </p>
        <Link href="/login" className="px-6 py-2 font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors">
            Volver al Inicio de Sesión
        </Link>
      </div>
    </div>
  );
};

export default AccountDeletedPage;
