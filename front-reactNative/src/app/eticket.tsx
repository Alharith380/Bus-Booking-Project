import React, { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../services/api';

type Ticket = Awaited<ReturnType<typeof api.getTicket>>;

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function ETicketScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = param(params.bookingId);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [errorMessage, setErrorMessage] = useState(bookingId ? '' : 'رقم الحجز غير متوفر.');

  useEffect(() => {
    let active = true;
    if (!bookingId) {
      return () => {
        active = false;
      };
    }

    api.getTicket(bookingId)
      .then((data) => {
        if (active) setTicket(data);
      })
      .catch((error: unknown) => {
        if (active) setErrorMessage(error instanceof Error ? error.message : 'تعذر تحميل التذكرة.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId]);

  return (
    <SafeAreaView className="flex-1 bg-almond">
      <View className="bg-cherry py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.replace('/home')}>
          <Text className="text-almond font-bold">الرئيسية 🏠</Text>
        </TouchableOpacity>
        <Text className="text-almond text-base font-bold">التذكرة الإلكترونية</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center', flexGrow: 1 }}>
        {loading ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : !ticket ? (
          <Text className="text-center text-gray-500 py-12">{errorMessage}</Text>
        ) : (
          <View className="bg-white w-full rounded-2xl p-6 border border-[#EFECE6]">
            <View className="bg-cherry p-3 rounded-xl mb-4 items-center">
              <Text className="text-almond text-lg font-bold">
                {ticket.trip?.origin ?? '—'} ➔ {ticket.trip?.destination ?? '—'}
              </Text>
              <Text className="text-xs text-almond opacity-80">
                {ticket.trip?.departureDateTime
                  ? new Date(ticket.trip.departureDateTime).toLocaleString('ar-SY')
                  : ''}
              </Text>
            </View>
            <View className="flex-row-reverse justify-between mb-3 border-b border-gray-100 pb-2">
              <Text className="text-gray-500 text-xs">حالة التذكرة</Text>
              <Text className="text-charcoal font-bold text-sm">{ticket.status}</Text>
            </View>
            <View className="flex-row-reverse justify-between mb-3 border-b border-gray-100 pb-2">
              <Text className="text-gray-500 text-xs">رقم الحجز</Text>
              <Text className="text-cherry font-bold text-sm">{ticket.bookingReference}</Text>
            </View>

            {ticket.passengers?.map((passenger) => (
              <View key={passenger.seatId} className="flex-row-reverse justify-between mb-3 border-b border-gray-100 pb-2">
                <Text className="text-gray-500 text-xs">{passenger.passengerName}</Text>
                <Text className="text-charcoal font-bold text-sm">مقعد {passenger.seatNumber}</Text>
              </View>
            ))}

            <View className="bg-gray-50 p-4 rounded-xl items-center border border-dashed border-gray-300 mt-2">
              <Text className="text-xs text-gray-500 mb-2">رمز التحقق الخاص بالتذكرة</Text>
              <Text selectable className="text-[10px] text-charcoal text-center">
                {ticket.qrPayload}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
