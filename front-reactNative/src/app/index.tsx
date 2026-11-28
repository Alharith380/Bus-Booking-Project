import React, { useState } from 'react';
import { Alert, ScrollView, Text, View, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { CustomButton } from '../components/CustomButton';
import { InputField } from '../components/InputField';
import { api } from '../services/api';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  // حالة جديدة للتحكم بإظهار أو إخفاء كلمة المرور
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!phone.trim() || !password) {
      Alert.alert('تنبيه', 'يرجى إدخال رقم الهاتف وكلمة السر');
      return;
    }

    setLoading(true);
    try {
      const response = await api.login(phone, password);
      
      if (response.success) {
        router.replace('/home'); 
      }
    } catch (error: any) {
      Alert.alert('خطأ', error.message || 'فشل تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-almond">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-8 items-center">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-cherry">
            <Text className="text-3xl">🚌</Text>
          </View>
          <Text className="mb-1 text-2xl font-bold text-cherry">أهلاً بعودتك</Text>
          <Text className="text-center text-xs text-gray-500">
            سجل الدخول برقم هاتفك لمتابعة حجوزاتك
          </Text>
        </View>

        <View>
          <InputField
            label="رقم الهاتف"
            placeholder="09xx xxx xxx"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          {/* حقل كلمة السر مع التحكم بإظهارها وإخفائها */}
          <View className="relative">
            <InputField
              label="كلمة السر"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword} 
            />
            
        
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              className="absolute left-4 top-10" 
            >
              <Text className="text-xl">{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
            </TouchableOpacity>
          </View>

          <View className="h-4" />

          <CustomButton
            title={loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
            onPress={handleLogin}
            disabled={loading}
            variant="primary"
          />

          <View className="h-2" />

          <CustomButton
            title="إنشاء حساب جديد"
            onPress={() => router.push('/register')}
            variant="outline"
          />
        </View>
      </ScrollView>
    </View>
  );
}