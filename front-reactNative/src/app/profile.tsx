import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api, type ApiUser } from '../services/api';

export default function ProfileScreen() {
  const [user, setUser] = useState<ApiUser | null>(api.getCachedUser());
  const [loading, setLoading] = useState(!user);

  useEffect(() => {
    let active = true;
    api.getCurrentUser()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل الملف الشخصي', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    Alert.alert('تسجيل الخروج', 'هل أنت متأكد من رغبتك في تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'نعم',
        onPress: () => {
          api.setToken(null);
          router.replace('/login');
        },
      },
    ]);
  };

  return (
    <View className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-6 items-center">
        <View className="w-20 h-20 bg-white/20 rounded-full items-center justify-center mb-2">
          <Text className="text-white text-xl font-bold">{user?.fullName?.slice(0, 1) ?? '؟'}</Text>
        </View>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Text className="text-white text-lg font-bold">{user?.fullName ?? 'المستخدم'}</Text>
            <Text className="text-white/80 text-xs">{user?.phone ?? ''}</Text>
          </>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="bg-white rounded-2xl p-2 border border-[#EFECE6] mb-4">
          <TouchableOpacity onPress={() => router.push('/my-bookings')} className="flex-row-reverse justify-between items-center p-4 border-b border-gray-100">
            <Text className="text-[#2C2C2C] font-medium text-sm">حجوزاتي</Text>
            <Text className="text-gray-400">🎫</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/notifications')} className="flex-row-reverse justify-between items-center p-4 border-b border-gray-100">
            <Text className="text-[#2C2C2C] font-medium text-sm">الإشعارات</Text>
            <Text className="text-gray-400">🔔</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/settings')} className="flex-row-reverse justify-between items-center p-4">
            <Text className="text-[#2C2C2C] font-medium text-sm">الإعدادات</Text>
            <Text className="text-gray-400">⚙️</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={handleLogout} className="bg-red-50 border border-red-200 rounded-2xl p-4 items-center">
          <Text className="text-[#8A1C14] font-bold text-sm">تسجيل الخروج</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
