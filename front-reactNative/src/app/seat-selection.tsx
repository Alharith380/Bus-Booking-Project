import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CustomButton } from '../components/CustomButton';
import { InputField } from '../components/InputField';
import { api, type TripSeat } from '../services/api';

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

type PassengerDraft = { name: string; phone: string };

export default function SeatSelectionScreen() {
  const params = useLocalSearchParams<{ tripId?: string; origin?: string; destination?: string; price?: string }>();
  const tripId = param(params.tripId);
  const origin = param(params.origin);
  const destination = param(params.destination);
  const pricePerSeat = Number(param(params.price)) || 0;
  const [seats, setSeats] = useState<TripSeat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<TripSeat[]>([]);
  const [passengers, setPassengers] = useState<Record<string, PassengerDraft>>({});
  const [loadingSeats, setLoadingSeats] = useState(Boolean(tripId));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!tripId) {
      Alert.alert('بيانات الرحلة ناقصة', 'ارجع إلى النتائج واختر رحلة صالحة.');
      return () => {
        active = false;
      };
    }

    api.getTripSeats(tripId)
      .then((result) => {
        if (active) setSeats(result.seats.filter((seat) => seat.isActive));
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل المقاعد', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoadingSeats(false);
      });

    return () => {
      active = false;
    };
  }, [tripId]);

  const rows = useMemo(() => {
    const grouped = new Map<number, TripSeat[]>();
    for (const seat of seats) {
      grouped.set(seat.rowNumber, [...(grouped.get(seat.rowNumber) ?? []), seat]);
    }
    return [...grouped.entries()].sort(([a], [b]) => a - b);
  }, [seats]);

  const toggleSeat = (seat: TripSeat) => {
    const selected = selectedSeats.some((item) => item.seatId === seat.seatId);
    if (selected) {
      setSelectedSeats((items) => items.filter((item) => item.seatId !== seat.seatId));
      return;
    }
    if (seat.state !== 'AVAILABLE' && !seat.heldByMe) {
      Alert.alert('المقعد غير متاح', 'تم حجز هذا المقعد أو احتجازه من مستخدم آخر.');
      return;
    }
    if (selectedSeats.length >= 10) {
      Alert.alert('تنبيه', 'يمكنك حجز 10 مقاعد كحد أقصى في المرة الواحدة.');
      return;
    }
    const user = api.getCachedUser();
    setSelectedSeats((items) => [...items, seat]);
    setPassengers((items) => ({
      ...items,
      [seat.seatId]: items[seat.seatId] ?? {
        name: selectedSeats.length === 0 ? user?.fullName ?? '' : '',
        phone: user?.phone ?? '',
      },
    }));
  };

  const updatePassenger = (seatId: string, field: keyof PassengerDraft, value: string) => {
    setPassengers((items) => {
      const passenger = items[seatId] ?? { name: '', phone: '' };
      return { ...items, [seatId]: { ...passenger, [field]: value } };
    });
  };

  const handleProceed = async () => {
    if (!selectedSeats.length) {
      Alert.alert('تنبيه', 'يرجى اختيار مقعد واحد على الأقل للمتابعة.');
      return;
    }
    if (!api.getToken()) {
      Alert.alert('تسجيل الدخول مطلوب', 'سجّل الدخول قبل حجز المقاعد.', [
        { text: 'ليس الآن', style: 'cancel' },
        { text: 'تسجيل الدخول', onPress: () => router.push('/login') },
      ]);
      return;
    }
    const incomplete = selectedSeats.find((seat) => !passengers[seat.seatId]?.name.trim());
    if (incomplete) {
      Alert.alert('بيانات المسافر ناقصة', `أدخل اسم المسافر للمقعد ${incomplete.seatNumber}.`);
      return;
    }

    setSubmitting(true);
    let holdId: string | null = null;
    try {
      const hold = await api.createHold(tripId, selectedSeats.map((seat) => seat.seatId));
      holdId = hold.holdId;
      const booking = await api.createBooking({
        tripId,
        holdId,
        passengers: selectedSeats.map((seat) => ({
          seatId: seat.seatId,
          passengerName: passengers[seat.seatId].name.trim(),
          ...(passengers[seat.seatId].phone.trim()
            ? { passengerPhone: passengers[seat.seatId].phone.trim() }
            : {}),
        })),
      });
      holdId = null;
      router.push({
        pathname: '/checkout',
        params: {
          bookingId: booking.id,
          bookingReference: booking.bookingReference,
        },
      });
    } catch (error) {
      if (holdId) {
        try {
          await api.releaseHold(holdId);
        } catch (releaseError) {
          const releaseMessage = releaseError instanceof Error ? releaseError.message : 'تعذر تحرير المقاعد.';
          const errorMessage = error instanceof Error ? error.message : 'فشل إنشاء الحجز.';
          Alert.alert('تعذر إتمام الحجز', `${errorMessage}\n${releaseMessage}`);
          setSubmitting(false);
          return;
        }
      }
      Alert.alert('تعذر إتمام الحجز', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedIds = new Set(selectedSeats.map((seat) => seat.seatId));

  return (
    <View className="flex-1 bg-almond">
      <View className="bg-cherry py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-almond font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-almond text-base font-bold">اختيار المقاعد ({origin} ➔ {destination})</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center' }}>
        <View className="flex-row-reverse gap-4 mb-6 bg-white p-3 rounded-2xl border border-[#EFECE6]">
          <Text className="text-xs text-gray-600">المتاح</Text>
          <Text className="text-xs text-cherry">المختار</Text>
          <Text className="text-xs text-gray-400">محجوز / محتجز</Text>
        </View>

        {loadingSeats ? (
          <ActivityIndicator size="large" color="#8A1C14" />
        ) : seats.length === 0 ? (
          <Text className="text-center text-gray-500 py-12">لا توجد مقاعد متاحة لهذه الرحلة.</Text>
        ) : (
          <View className="bg-white w-full rounded-3xl p-4 border border-[#EFECE6] mb-6">
            <Text className="text-center text-xs font-bold text-gray-400 mb-4 pb-2 border-b border-gray-100">
              مقدمة البولمان
            </Text>
            {rows.map(([rowNumber, rowSeats]) => (
              <View key={rowNumber} className="flex-row-reverse justify-center gap-3 mb-3">
                {rowSeats.map((seat) => {
                  const isSelected = selectedIds.has(seat.seatId);
                  const unavailable = seat.state !== 'AVAILABLE' && !seat.heldByMe;
                  return (
                    <TouchableOpacity
                      key={seat.seatId}
                      disabled={unavailable}
                      accessibilityRole="button"
                      accessibilityLabel={`مقعد ${seat.seatNumber}`}
                      onPress={() => toggleSeat(seat)}
                      className={`w-12 h-12 rounded-xl items-center justify-center border ${
                        isSelected
                          ? 'bg-cherry border-cherry'
                          : unavailable
                            ? 'bg-gray-200 border-gray-300'
                            : 'bg-white border-gray-300'
                      }`}
                    >
                      <Text className={`font-bold text-xs ${isSelected ? 'text-white' : 'text-gray-700'}`}>
                        {seat.seatNumber}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        )}

        {selectedSeats.map((seat) => (
          <View key={seat.seatId} className="w-full bg-white rounded-2xl p-4 mb-3 border border-[#EFECE6]">
            <Text className="text-sm font-bold text-cherry text-right mb-3">بيانات المسافر — المقعد {seat.seatNumber}</Text>
            <InputField
              label="اسم المسافر"
              placeholder="الاسم الكامل"
              value={passengers[seat.seatId]?.name ?? ''}
              onChangeText={(value) => updatePassenger(seat.seatId, 'name', value)}
            />
            <InputField
              label="رقم الهاتف (اختياري)"
              placeholder="09xx xxx xxx"
              value={passengers[seat.seatId]?.phone ?? ''}
              onChangeText={(value) => updatePassenger(seat.seatId, 'phone', value)}
              keyboardType="phone-pad"
            />
          </View>
        ))}
      </ScrollView>

      <View className="p-4 bg-white border-t border-[#EFECE6] flex-row-reverse justify-between items-center">
        <View>
          <Text className="text-xs text-gray-500 text-right">المقاعد المختارة: {selectedSeats.length}</Text>
          <Text className="text-base font-bold text-cherry">
            {(selectedSeats.length * pricePerSeat).toLocaleString('ar-SY')} ل.س
          </Text>
        </View>
        <View className="w-1/2">
          <CustomButton
            title={submitting ? 'جاري إنشاء الحجز...' : 'متابعة للدفع'}
            onPress={handleProceed}
            disabled={submitting || loadingSeats || !selectedSeats.length}
          />
        </View>
      </View>
    </View>
  );
}
