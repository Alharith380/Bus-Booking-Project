import React from 'react';
import { View, Text, TextInput } from 'react-native';

interface InputFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'numeric';
}

export const InputField: React.FC<InputFieldProps> = ({ 
  label, 
  placeholder, 
  value, 
  onChangeText, 
  secureTextEntry = false,
  keyboardType = 'default'
}) => (
  <View className="mb-4">
    <Text className="text-sm font-semibold text-charcoal mb-1.5 text-right">{label}</Text>
    <TextInput
      className="bg-almond border border-[#EFECE6] rounded-lg px-3 py-2.5 text-charcoal text-right text-sm"
      placeholder={placeholder}
      placeholderTextColor="#A0A0A0"
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
    />
  </View>
);