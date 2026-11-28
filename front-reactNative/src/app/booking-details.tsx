import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CustomButton } from '../components/CustomButton';
import { api, type Booking } from '../services/api';

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    PENDING: 'بانتظار الدفع',
    CONFIRMED: 'مؤكد',
    COMPLETED: 'مكتمل',
    CANCELLED: 'ملغى',
    EXPIRED: 'منتهي',
  };
  return labels[status] ?? status;
}

export default function BookingDetailsScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = param(params.bookingId);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    if (!bookingId) {
      Alert.alert('بيانات الحجز ناقصة', 'ارجع إلى قائمة حجوزاتي واختر حجزاً.');
      return () => {
        active = false;
      };
    }

    api.getBooking(bookingId)
      .then((data) => {
        if (active) setBooking(data);
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل الحجز', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId]);

  const refreshBooking = async () => {
    if (!bookingId) return;
    setLoading(true);
    try {
      setBooking(await api.getBooking(bookingId));
    } catch (error) {
      Alert.alert('تعذر تحميل الحجز', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  const confirmCancellation = async () => {
    if (!booking) return;
    setCancelling(true);
    try {
      const result = await api.cancelBooking(booking.id, 'طلب الإلغاء من التطبيق', true);
      if (!result.cancelled) {
        Alert.alert('تعذر الإلغاء', 'لا يسمح بإلغاء هذا الحجز في الوقت الحالي.');
        return;
      }
      Alert.alert('تم إلغاء الحجز', `قيمة الاسترداد: ${result.refundAmount.toLocaleString('ar-SY')} ل.س`);
      await refreshBooking();
    } catch (error) {
      Alert.alert('تعذر إلغاء الحجز', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelPrompt = async () => {
    if (!booking) return;
    try {
      const preview = await api.cancelBooking(booking.id, 'طلب الإلغاء من التطبيق', false);
      if (!preview.allowed) {
        Alert.alert('لا يمكن الإلغاء', 'لا يسمح بإلغاء هذا الحجز في الوقت الحالي.');
        return;
      }
      Alert.alert(
        'تأكيد إلغاء الحجز',
        `نسبة الاسترداد ${preview.refundPercent}%، وقيمته ${preview.refundAmount.toLocaleString('ar-SY')} ل.س. هل تريد المتابعة؟`,
        [
          { text: 'تراجع', style: 'cancel' },
          { text: 'تأكيد الإلغاء', style: 'destructive', onPress: () => void confirmCancellation() },
        ],
      );
    } catch (error) {
      Alert.alert('تعذر فحص الإلغاء', error instanceof Error ? error.message : 'حاول مجدداً.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-white font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-white text-base font-bold">تفاصيل الحجز</Text>
        <TouchableOpacity onPress={refreshBooking}>
          <Text className="text-white text-xs">تحديث</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {loading ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : !booking ? (
          <Text className="text-center text-gray-500 py-12">تعذر عرض بيانات الحجز.</Text>
        ) : (
          <>
            <View className="bg-white rounded-2xl p-4 mb-4 border border-[#EFECE6]">
              <View className="flex-row-reverse justify-between items-center mb-4">
                <Text className="text-xs text-gray-400">{booking.bookingReference}</Text>
                <View className="bg-[#85C1B9]/20 px-3 py-1 rounded-md">
                  <Text className="text-xs font-bold text-[#35877C]">{statusLabel(booking.status)}</Text>
                </View>
              </View>
              <Text className="text-base font-bold text-[#2C2C2C] text-right mb-2">
                {booking.trip?.origin ?? '—'} ➔ {booking.trip?.destination ?? '—'}
              </Text>
              <Text className="text-xs text-gray-500 text-right mb-4">
                {booking.trip?.departureDateTime
                  ? new Date(booking.trip.departureDateTime).toLocaleString('ar-SY')
                  : 'موعد الرحلة غير متاح'}
              </Text>
              <Text className="text-xs font-bold text-[#2C2C2C] text-right mb-2">المسافرون والمقاعد</Text>
              {(booking.passengers ?? []).map((passenger) => (
                <Text key={passenger.seatId} className="text-xs text-gray-600 text-right mb-2">
                  {passenger.passengerName} — مقعد {passenger.seatNumber}
                </Text>
              ))}
              <View className="pt-3 border-t border-gray-100 flex-row-reverse justify-between items-center">
                <Text className="text-sm font-bold text-[#8A1C14]">
                  {booking.totalPrice.toLocaleString('ar-SY')} ل.س
                </Text>
                <Text className="text-xs text-gray-500">الدفع: {booking.paymentStatus}</Text>
              </View>
            </View>

            <View className="gap-3">
              {['CONFIRMED', 'COMPLETED'].includes(booking.status) ? (
                <CustomButton
                  title="التذكرة الإلكترونية"
                  onPress={() => router.push({ pathname: '/eticket', params: { bookingId: booking.id } })}
                />
              ) : booking.status === 'PENDING' ? (
                <CustomButton
                  title="متابعة الدفع"
                  onPress={() => router.push({ pathname: '/checkout', params: { bookingId: booking.id } })}
                />
              ) : null}
              {['PENDING', 'CONFIRMED'].includes(booking.status) ? (
                <TouchableOpacity
                  disabled={cancelling}
                  onPress={handleCancelPrompt}
                  className="py-3 items-center justify-center rounded-xl bg-red-50 border border-red-200"
                >
                  <Text className="text-[#8A1C14] font-bold text-sm">
                    {cancelling ? 'جاري الإلغاء...' : 'إلغاء الحجز'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
