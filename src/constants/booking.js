// 默认由门店核验首单并结算。开放新预付单还需要后端相应接口确认可用。
export const prepaidBookingEnabled = import.meta.env.VITE_BOOKING_PREPAY === 'true'
