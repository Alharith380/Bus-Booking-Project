import React from 'react';
import { SafeAreaView, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';

export default function SettingsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-4 px-4 flex-row-reverse justify-between items-center shadow-md">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-[#F7F2EB] font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-[#F7F2EB] text-base font-bold">الإعدادات</Text>
        <View />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="bg-white rounded-2xl p-4 shadow-sm border border-[#EFECE6]">
          <View className="flex-row-reverse justify-between items-center py-3 border-b border-gray-100">
            <Text className="text-[#2C2C2C] font-medium text-sm">اللغة</Text>
            <Text className="text-[#8A1C14] text-xs font-bold">العربية</Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/notifications')}
            className="flex-row-reverse justify-between items-center py-3 border-b border-gray-100"
          >
            <Text className="text-[#2C2C2C] font-medium text-sm">إشعارات الحجوزات والرحلات</Text>
            <Text className="text-[#8A1C14] text-xs font-bold">عرض الإشعارات ←</Text>
          </TouchableOpacity>
          <Text className="text-right text-gray-500 text-xs py-3 leading-5">
            تظهر الإشعارات التي يرسلها الخادم عند تأكيد الحجز أو إلغائه أو انتهاء مهلة الدفع.
          </Text>

          <TouchableOpacity className="flex-row-reverse justify-between items-center py-3">
            <Text className="text-[#2C2C2C] font-medium text-sm">عن التطبيق</Text>
            <Text className="text-gray-400">ℹ️</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-center text-gray-400 text-xs mt-6">الإصدار 1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}