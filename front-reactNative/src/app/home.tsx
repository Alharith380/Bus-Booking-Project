import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { CustomButton } from '../components/CustomButton';
import { InputField } from '../components/InputField';
import { api, type Booking, type City } from '../services/api';

function today(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export default function HomeScreen() {
  const [origin, setOrigin] = useState('دمشق');
  const [destination, setDestination] = useState('حلب');
  const [date, setDate] = useState(today());
  const [cities, setCities] = useState<City[]>([]);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [loadingCities, setLoadingCities] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    let active = true;
    api.getCities()
      .then((items) => {
        if (active) setCities(items.filter((city) => city.isActive));
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل المدن', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    if (api.getToken()) {
      api.getMyBookings()
        .then((bookings) => {
          if (active) {
            setNextBooking(bookings.find((booking) => ['PENDING', 'CONFIRMED'].includes(booking.status)) ?? null);
          }
        })
        .catch((error: unknown) => {
          if (active) Alert.alert('تعذر تحميل الحجوزات', error instanceof Error ? error.message : 'حاول مجدداً.');
        });
      api.getNotifications(true)
        .then((items) => {
          if (active) setUnreadNotifications(items.length);
        })
        .catch((error: unknown) => {
          if (active) Alert.alert('تعذر تحميل الإشعارات', error instanceof Error ? error.message : 'حاول مجدداً.');
        });
    }

    return () => {
      active = false;
    };
  }, []);

  const resolveCity = (name: string) =>
    cities.find((city) => city.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase());

  const handleSearch = () => {
    const originCity = resolveCity(origin);
    const destinationCity = resolveCity(destination);
    if (!originCity || !destinationCity) {
      Alert.alert('تنبيه', 'اختر مدينتي الانطلاق والوصول من المدن المتاحة.');
      return;
    }
    if (originCity.id === destinationCity.id) {
      Alert.alert('تنبيه', 'يجب أن تكون مدينتا الانطلاق والوصول مختلفتين.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('تنبيه', 'أدخل التاريخ بصيغة YYYY-MM-DD.');
      return;
    }

    router.push({
      pathname: '/trip-results',
      params: {
        originId: originCity.id,
        destinationId: destinationCity.id,
        origin: originCity.name,
        destination: destinationCity.name,
        date,
      },
    });
  };

  const handleShowAllTrips = () => {
    router.push({ pathname: '/trip-results', params: { all: 'true' } });
  };

  return (
    <View className="flex-1 bg-[#F7F2EB]">
      <View className="px-6 py-4 flex-row-reverse justify-between items-center bg-[#8A1C14]">
        <View className="items-end">
          <Text className="text-[#F7F2EB] text-lg font-bold">
            مرحباً {api.getCachedUser()?.fullName ?? 'بك'}
          </Text>
          <Text className="text-[#F7F2EB]/80 text-xs">إلى أين تريد السفر اليوم؟</Text>
        </View>
        <View className="flex-row gap-2">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="الإشعارات"
            onPress={() => router.push('/notifications')}
            className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
          >
            <Text className="text-white text-base">🔔</Text>
            {unreadNotifications > 0 ? (
              <View className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full bg-white items-center justify-center px-1">
                <Text className="text-[9px] text-[#8A1C14] font-bold">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="حجوزاتي"
            onPress={() => router.push('/my-bookings')}
            className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
          >
            <Text className="text-white text-base">🎫</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="الملف الشخصي"
            onPress={() => router.push('/profile')}
            className="w-10 h-10 bg-white/10 rounded-full items-center justify-center"
          >
            <Text className="text-white text-base">👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="bg-white rounded-2xl p-5 shadow-sm mb-6 border border-[#EFECE6]">
          <InputField label="من أين" placeholder="اختر مدينة الانطلاق" value={origin} onChangeText={setOrigin} />
          <InputField label="إلى أين" placeholder="اختر مدينة الوصول" value={destination} onChangeText={setDestination} />
          <InputField
            label="تاريخ السفر (YYYY-MM-DD)"
            placeholder="2026-11-17"
            value={date}
            onChangeText={setDate}
          />

          {loadingCities ? (
            <ActivityIndicator color="#8A1C14" />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8, paddingVertical: 4 }}>
              {cities.map((city) => (
                <TouchableOpacity
                  key={city.id}
                  onPress={() => setDestination(city.name)}
                  className="bg-[#F7F2EB] px-3 py-2 rounded-full border border-[#EFECE6]"
                >
                  <Text className="text-xs text-[#2C2C2C]">{city.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          <View className="h-2" />
          <CustomButton
            title="ابحث عن رحلة"
            onPress={handleSearch}
            disabled={loadingCities}
          />
          <View className="h-2" />
          <CustomButton
            title="عرض كل الرحلات المتاحة"
            onPress={handleShowAllTrips}
            variant="outline"
          />
        </View>

        <View className="mb-6">
          <Text className="text-sm font-bold text-[#2C2C2C] mb-3 text-right">وجهات شائعة</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row-reverse', gap: 8 }}>
            {cities.filter((city) => city.name !== origin).slice(0, 6).map((city) => (
              <TouchableOpacity
                key={city.id}
                onPress={() => setDestination(city.name)}
                className="bg-white px-4 py-2 rounded-full border border-[#EFECE6]"
              >
                <Text className="text-xs text-[#2C2C2C] font-medium">{city.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {nextBooking ? (
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/booking-details', params: { bookingId: nextBooking.id } })}
            className="bg-white rounded-2xl p-4 shadow-sm border border-[#EFECE6]"
          >
            <Text className="text-xs text-[#8A1C14] font-bold text-right mb-2">رحلتك القادمة</Text>
            <Text className="text-sm font-bold text-[#2C2C2C] text-right mb-1">
              {nextBooking.trip?.origin ?? '—'} ➔ {nextBooking.trip?.destination ?? '—'}
            </Text>
            <Text className="text-xs text-gray-500 text-right">
              رقم الحجز: {nextBooking.bookingReference}
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}
