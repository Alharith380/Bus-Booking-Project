import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CustomButton } from '../components/CustomButton';
import { api, type Trip } from '../services/api';

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function time(value: string): string {
  return new Date(value).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' });
}

export default function TripResultsScreen() {
  const params = useLocalSearchParams<{
    originId?: string;
    destinationId?: string;
    origin?: string;
    destination?: string;
    date?: string;
    all?: string;
  }>();
  const originId = param(params.originId);
  const destinationId = param(params.destinationId);
  const origin = param(params.origin);
  const destination = param(params.destination);
  const date = param(params.date);
  const showAll = param(params.all) === 'true';
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(showAll || Boolean(originId && destinationId && date));

  useEffect(() => {
    let active = true;
    if (!showAll && (!originId || !destinationId || !date)) {
      Alert.alert('بيانات البحث ناقصة', 'ارجع إلى صفحة البحث واختر مدينتي الرحلة وتاريخها.');
      return () => {
        active = false;
      };
    }

    api.searchTrips(
      showAll ? undefined : originId,
      showAll ? undefined : destinationId,
      showAll ? undefined : date,
    )
      .then((items) => {
        if (active) setTrips(items);
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل الرحلات', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [originId, destinationId, date, showAll]);

  return (
    <View className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-[#F7F2EB] font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-[#F7F2EB] text-base font-bold">
          {showAll ? 'كل الرحلات المتاحة' : `${origin} ➔ ${destination}`}
        </Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
        <Text className="text-xs text-gray-500 mb-3 text-right">
          {showAll ? 'الرحلات القادمة المتاحة' : `تاريخ السفر: ${date}`} ·{' '}
          {loading ? 'جاري البحث...' : `تم العثور على ${trips.length} رحلات`}
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : trips.length === 0 ? (
          <Text className="text-center text-gray-500 py-12">
            {showAll ? 'لا توجد رحلات قادمة متاحة حالياً.' : 'لا توجد رحلات متاحة لهذا التاريخ.'}
          </Text>
        ) : trips.map((trip) => (
          <View key={trip.id} className="bg-white rounded-2xl p-4 mb-3 border border-[#EFECE6] shadow-sm">
            {showAll ? (
              <Text className="text-sm font-bold text-[#2C2C2C] text-right mb-2">
                {trip.origin?.name ?? '—'} ➔ {trip.destination?.name ?? '—'}
              </Text>
            ) : null}
            <View className="flex-row-reverse justify-between mb-2">
              <Text className="text-base font-bold text-[#8A1C14]">
                {showAll
                  ? `${new Date(trip.departureDateTime).toLocaleDateString('ar-SY')} · `
                  : ''}
                {time(trip.departureDateTime)} ➔ {time(trip.arrivalDateTime)}
              </Text>
              <Text className="text-base font-bold text-[#85C1B9]">
                {trip.price.toLocaleString('ar-SY')} ل.س
              </Text>
            </View>
            <Text className="text-xs text-gray-500 text-right mb-4">
              {trip.bus?.busType ?? trip.bus?.busName ?? 'بولمان'} · المقاعد المتاحة: {trip.availableSeats}
            </Text>
            <CustomButton
              title="اختيار المقاعد"
              variant="secondary"
              onPress={() => router.push({
                pathname: '/seat-selection',
                params: {
                  tripId: trip.id,
                  origin: trip.origin?.name ?? origin,
                  destination: trip.destination?.name ?? destination,
                  price: String(trip.price),
                },
              })}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
