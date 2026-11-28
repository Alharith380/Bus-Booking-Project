import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { CustomButton } from '../components/CustomButton';
import { api, type Booking } from '../services/api';

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = param(params.bookingId);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let active = true;
    if (!bookingId) {
      Alert.alert('بيانات الحجز ناقصة', 'ارجع واختر الرحلة من جديد.');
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

  const handleRefresh = async () => {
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

  const handlePayment = async () => {
    if (!booking || booking.status !== 'PENDING') return;
    setPaying(true);
    try {
      const session = await api.createCheckoutSession(booking.id);
      await WebBrowser.openBrowserAsync(session.url);
      let updatedBooking: Booking;
      let confirmationError: unknown;
      try {
        await api.confirmStripePayment(booking.id, session.sessionId);
        updatedBooking = await api.getBooking(booking.id);
      } catch (error) {
        confirmationError = error;
        updatedBooking = await api.getBooking(booking.id);
      }
      setBooking(updatedBooking);
      if (['CONFIRMED', 'COMPLETED'].includes(updatedBooking.status)) {
        Alert.alert('تم تأكيد الدفع', 'تم تأكيد الحجز من الخادم.', [
          { text: 'عرض التذكرة', onPress: () => router.push({ pathname: '/eticket', params: { bookingId: booking.id } }) },
        ]);
      } else {
        Alert.alert(
          'لم يتم تأكيد الدفع',
          `${confirmationError instanceof Error ? confirmationError.message : 'قد تكون أغلقت صفحة الدفع قبل إتمامه.'}\nتحقق من حالة الحجز قبل إعادة المحاولة.`,
        );
      }
    } catch (error) {
      Alert.alert('تعذر بدء الدفع', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <View className="flex-1 bg-almond">
      <View className="bg-cherry py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-almond font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-almond text-base font-bold">إتمام الدفع والحجز</Text>
        <TouchableOpacity onPress={handleRefresh}>
          <Text className="text-almond text-xs">تحديث</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {loading ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : !booking ? (
          <Text className="text-center text-gray-500 py-12">تعذر عرض بيانات الحجز.</Text>
        ) : (
          <>
            <View className="bg-white rounded-2xl p-5 mb-4 border border-[#EFECE6]">
              <Text className="text-base font-bold text-cherry mb-3 text-right">ملخص الحجز</Text>
              <View className="flex-row-reverse justify-between mb-3">
                <Text className="text-gray-500 text-xs">رقم الحجز</Text>
                <Text className="text-charcoal font-bold text-sm">{booking.bookingReference}</Text>
              </View>
              <View className="flex-row-reverse justify-between mb-3">
                <Text className="text-gray-500 text-xs">مسار الرحلة</Text>
                <Text className="text-charcoal font-bold text-sm">
                  {booking.trip?.origin ?? '—'} ➔ {booking.trip?.destination ?? '—'}
                </Text>
              </View>
              <View className="flex-row-reverse justify-between mb-3">
                <Text className="text-gray-500 text-xs">المقاعد</Text>
                <Text className="text-charcoal font-bold text-sm">
                  {booking.seats.map((seat) => seat.seatNumber).join('، ') || '—'}
                </Text>
              </View>
              <View className="flex-row-reverse justify-between items-center pt-2 border-t border-gray-100">
                <Text className="text-gray-700 font-bold text-sm">المبلغ الإجمالي</Text>
                <Text className="text-lg font-bold text-seafoam">
                  {booking.totalPrice.toLocaleString('ar-SY')} ل.س
                </Text>
              </View>
              {booking.expiresAt ? (
                <Text className="text-xs text-gray-500 text-right mt-3">
                  صالح حتى: {new Date(booking.expiresAt).toLocaleString('ar-SY')}
                </Text>
              ) : null}
            </View>

            {['CONFIRMED', 'COMPLETED'].includes(booking.status) ? (
              <CustomButton
                title="عرض التذكرة الإلكترونية"
                onPress={() => router.push({ pathname: '/eticket', params: { bookingId: booking.id } })}
              />
            ) : booking.status === 'PENDING' ? (
              <>
                <View className="bg-white rounded-2xl p-5 mb-6 border border-[#EFECE6]">
                  <Text className="text-base font-bold text-cherry mb-2 text-right">الدفع عبر Stripe</Text>
                  <Text className="text-xs text-gray-500 text-right leading-5">
                    ستنتقل إلى صفحة دفع آمنة. يعتمد تأكيد الحجز على وصول تأكيد الدفع من الخادم.
                  </Text>
                </View>
                <CustomButton
                  title={paying ? 'جاري فتح الدفع...' : 'الدفع وتأكيد الحجز'}
                  onPress={handlePayment}
                  disabled={paying}
                />
              </>
            ) : (
              <Text className="text-center text-gray-500 py-8">
                حالة الحجز: {booking.status}
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
