import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { api, type ApiNotification } from '../services/api';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    api.getNotifications()
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch((error: unknown) => {
        if (active) Alert.alert('تعذر تحميل الإشعارات', error instanceof Error ? error.message : 'حاول مجدداً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshNotifications = async () => {
    setLoading(true);
    try {
      setNotifications(await api.getNotifications());
    } catch (error) {
      Alert.alert('تعذر تحميل الإشعارات', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (item: ApiNotification) => {
    if (item.isRead) return;
    try {
      const updated = await api.markNotificationRead(item.id);
      setNotifications((items) => items.map((notification) =>
        notification.id === updated.id ? updated : notification,
      ));
    } catch (error) {
      Alert.alert('تعذر تحديث الإشعار', error instanceof Error ? error.message : 'حاول مجدداً.');
    }
  };

  const markAllRead = async () => {
    setUpdating(true);
    try {
      await api.markAllNotificationsRead();
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
    } catch (error) {
      Alert.alert('تعذر تحديث الإشعارات', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setUpdating(false);
    }
  };

  const hasUnread = notifications.some((item) => !item.isRead);

  return (
    <SafeAreaView className="flex-1 bg-[#F7F2EB]">
      <View className="bg-[#8A1C14] py-4 px-4 flex-row-reverse justify-between items-center">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-white font-bold">← العودة</Text>
        </TouchableOpacity>
        <Text className="text-white text-base font-bold">الإشعارات</Text>
        <TouchableOpacity onPress={hasUnread ? markAllRead : refreshNotifications} disabled={updating}>
          <Text className="text-white text-xs">{hasUnread ? 'قراءة الكل' : 'تحديث'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
        {loading ? (
          <View className="flex-1 justify-center items-center py-20">
            <ActivityIndicator size="large" color="#8A1C14" />
            <Text className="text-gray-500 mt-2 text-xs">جاري تحميل الإشعارات...</Text>
          </View>
        ) : notifications.length === 0 ? (
          <View className="flex-1 justify-center items-center py-20">
            <Text className="text-4xl mb-2">📭</Text>
            <Text className="text-gray-500 text-sm">لا توجد إشعارات حالياً.</Text>
          </View>
        ) : notifications.map((item) => (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="button"
            onPress={() => void markRead(item)}
            className={`rounded-2xl p-4 mb-3 border shadow-sm ${
              item.isRead ? 'bg-white border-[#EFECE6]' : 'bg-[#FFF8F4] border-[#E8C6C1]'
            }`}
          >
            <View className="flex-row-reverse justify-between items-center mb-1">
              <Text className="text-sm font-bold text-[#2C2C2C]">{item.title}</Text>
              {!item.isRead ? <View className="w-2 h-2 rounded-full bg-[#8A1C14]" /> : null}
            </View>
            <Text className="text-xs text-gray-600 text-right leading-5">{item.message}</Text>
            <Text className="text-[10px] text-gray-400 text-right mt-2">
              {new Date(item.createdAt).toLocaleString('ar-SY')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
