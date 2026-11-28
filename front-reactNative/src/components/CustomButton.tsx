import React from 'react';
import { TouchableOpacity, Text } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
}

export const CustomButton: React.FC<ButtonProps> = ({ 
  title, 
  onPress, 
  variant = 'primary', 
  disabled = false 
}) => {
  const getStyles = () => {
    if (disabled) return 'bg-gray-200 border-gray-300';
    if (variant === 'primary') return 'bg-cherry border-cherry';
    if (variant === 'secondary') return 'bg-seafoam border-seafoam';
    return 'bg-transparent border-cherry border-[1.5px]';
  };

  const getTextColor = () => {
    if (disabled) return 'text-gray-400';
    if (variant === 'outline') return 'text-cherry';
    return 'text-almond';
  };

  return (
    <TouchableOpacity 
      className={`py-3 px-4 rounded-xl items-center justify-center ${getStyles()}`}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text className={`text-base font-bold ${getTextColor()}`}>{title}</Text>
    </TouchableOpacity>
  );
};