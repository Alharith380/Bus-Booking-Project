import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import '../global.css';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F7F2EB' }} edges={['top', 'bottom']}>
        <View className="flex-1 bg-[#F7F2EB]">
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { 
                backgroundColor: '#F7F2EB',
                
              },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="register" options={{ headerShown: false }} />
            <Stack.Screen name="home" options={{ headerShown: false }} />
            <Stack.Screen name="trip-results" options={{ headerShown: false }} />
            <Stack.Screen name="seat-selection" options={{ headerShown: false }} />
            <Stack.Screen name="checkout" options={{ headerShown: false }} />
            <Stack.Screen name="eticket" options={{ headerShown: false }} />
            <Stack.Screen name="my-bookings" options={{ headerShown: false }} />
            <Stack.Screen name="booking-details" options={{ headerShown: false }} />
            <Stack.Screen name="profile" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ headerShown: false }} />
            <Stack.Screen name="notifications" options={{ headerShown: false }} />
          </Stack>
        </View>
      </SafeAreaView>
    </ThemeProvider>
  );
}