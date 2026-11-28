import React, { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { CustomButton } from '../components/CustomButton';
import { InputField } from '../components/InputField';
import { router } from 'expo-router';
import { api } from '../services/api';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName || !phone || !password || !confirmPassword) {
      Alert.alert('تنبيه', 'يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('خطأ', 'كلمتا السر غير متطابقتين');
      return;
    }

    setLoading(true);
    try {
      await api.register({ fullName: fullName.trim(), phone: phone.trim(), password });
      router.replace('/home');
    } catch (error) {
      Alert.alert('تعذر إنشاء الحساب', error instanceof Error ? error.message : 'حاول مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-almond">
      <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }}>
        
        <View className="mb-6 mt-4">
          <Text className="text-2xl font-bold text-cherry mb-1 text-right">إنشاء حساب</Text>
          <Text className="text-xs text-gray-500 text-right">أنشئ حسابك لتجز مقعدك بسهولة</Text>
        </View>

        {/* حقول نموذج التسجيل */}
        <View className="space-y-4">
          <InputField 
            label="الاسم الكامل" 
            placeholder="مثال: أحمد الخطيب" 
            value={fullName} 
            onChangeText={setFullName} 
          />

          <InputField 
            label="رقم الهاتف" 
            placeholder="0944 123 456" 
            value={phone} 
            onChangeText={setPhone} 
            keyboardType="phone-pad" 
          />

          <InputField 
            label="كلمة السر" 
            placeholder="8 أحرف على الأقل" 
            value={password} 
            onChangeText={setPassword} 
            secureTextEntry={true} 
          />

          <InputField 
            label="تأكيد كلمة السر" 
            placeholder="أعد كتابة كلمة السر" 
            value={confirmPassword} 
            onChangeText={setConfirmPassword} 
            secureTextEntry={true} 
          />

          <View className="h-4" />

          <CustomButton 
            title={loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب"} 
            onPress={handleRegister} 
            disabled={loading}
            variant="primary"
          />

          <View className="items-center mt-4">
            <Text> ديك حساب مسبقاً؟{' '}</Text>
         
            <Text 
              className="text-cherry font-bold text-xs" 
              onPress={() => router.back()}
            >
              سجل الدخول
            </Text>
          </View>
        </View>

      </ScrollView>
    </View>
  );
}