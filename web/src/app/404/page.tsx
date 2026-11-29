import React from 'react';
import ErrorScreen from '@/components/ErrorScreen';

export default function Page404() {
  return (
    <ErrorScreen
      statusCode={404}
      title="Sahifa topilmadi"
      message="Kechirasiz, siz murojaat qilgan video yoki sahifa mavjud emas, o'chirilgan yoki manzili noto'g'ri kiritilgan."
      actionText="Bosh sahifaga qaytish"
      actionHref="/"
    />
  );
}
