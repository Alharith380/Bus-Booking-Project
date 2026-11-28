import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api, type Booking } from '../services/api';

const HISTORY_STATUSES = new Set(['CANCELLED', 'COMPLETED', 'EXPIRED']);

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

export default function MyBookingsScreen() {
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.getMyBookings()
      .then((items) => {
        if (active) setBookings(items);
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل الحجوزات', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshBookings = async () => {
    setLoading(true);
    try {
      setBookings(await api.getMyBookings());
    } catch (error) {
      Alert.alert('تعذر تحميل الحجوزات', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  const visibleBookings = bookings.filter((booking) =>
    activeTab === 'history'
      ? HISTORY_STATUSES.has(booking.status)
      : !HISTORY_STATUSES.has(booking.status),
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-white font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-white text-base font-bold">حجوزاتي</Text>
        <TouchableOpacity onPress={refreshBookings}>
          <Text className="text-white text-xs">تحديث</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row-reverse bg-white p-2 border-b border-[#EFECE6] justify-center gap-4">
        {(['active', 'history'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            className={`px-6 py-2 rounded-xl ${activeTab === tab ? 'bg-[#8A1C14]' : 'bg-transparent'}`}
          >
            <Text className={`text-xs font-bold ${activeTab === tab ? 'text-white' : 'text-gray-500'}`}>
              {tab === 'active' ? 'النشطة' : 'السابقة'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
        {loading ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : visibleBookings.length === 0 ? (
          <Text className="text-center text-gray-500 py-12">لا توجد حجوزات في هذا القسم.</Text>
        ) : visibleBookings.map((booking) => (
          <TouchableOpacity
            key={booking.id}
            onPress={() => router.push({ pathname: '/booking-details', params: { bookingId: booking.id } })}
            className="bg-white rounded-2xl p-4 mb-3 border border-[#EFECE6] shadow-sm"
          >
            <View className="flex-row-reverse justify-between items-center mb-2">
              <Text className="text-xs text-gray-400">{booking.bookingReference}</Text>
              <View className="bg-[#85C1B9]/20 px-2.5 py-1 rounded-md">
                <Text className="text-[10px] font-bold text-[#35877C]">{statusLabel(booking.status)}</Text>
              </View>
            </View>
            <Text className="text-sm font-bold text-[#2C2C2C] text-right mb-1">
              {booking.trip?.origin ?? '—'} ➔ {booking.trip?.destination ?? '—'}
            </Text>
            <Text className="text-xs text-gray-500 text-right mb-3">
              {booking.trip?.departureDateTime
                ? new Date(booking.trip.departureDateTime).toLocaleString('ar-SY')
                : 'موعد الرحلة غير متاح'}
            </Text>
            <View className="flex-row-reverse justify-between items-center pt-2 border-t border-gray-100">
              <Text className="text-sm font-bold text-[#85C1B9]">
                {booking.totalPrice.toLocaleString('ar-SY')} ل.س
              </Text>
              <Text className="text-xs text-[#8A1C14] font-medium">
                عرض التفاصيل ←
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
