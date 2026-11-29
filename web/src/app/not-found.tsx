import React from 'react';
import ErrorScreen from '@/components/ErrorScreen';

export default function NotFound() {
  return (
    <ErrorScreen
      statusCode={404}
      title="Sahifa topilmadi"
      message="Kechirasiz, siz murojaat qilgan havola mavjud emas, o'chirilgan yoki manzili noto'g'ri kiritilgan."
      actionText="Bosh sahifaga qaytish"
      actionHref="/"
    />
  );
}
