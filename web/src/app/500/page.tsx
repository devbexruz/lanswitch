import React from 'react';
import ErrorScreen from '@/components/ErrorScreen';

export default function Page500() {
  return (
    <ErrorScreen
      statusCode={500}
      title="Serverda texnik xatolik"
      message="Serverda texnik xatolik yuz berdi yoki xizmat yangilanmoqda. Bir necha daqiqadan so'ng qayta urinib ko'ring."
      actionText="Bosh sahifaga qaytish"
      actionHref="/"
    />
  );
}
