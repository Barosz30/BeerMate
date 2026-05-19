import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text className={`text-xl ${focused ? 'opacity-100' : 'opacity-50'}`}>{label}</Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#1a1208' },
        headerTintColor: '#ffecc7',
        tabBarStyle: {
          backgroundColor: '#1a1208',
          borderTopColor: '#3d2e18',
        },
        tabBarActiveTintColor: '#f97c07',
        tabBarInactiveTintColor: '#8a7355',
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Odkrywaj',
          tabBarIcon: ({ focused }) => <TabIcon label="🍺" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: 'Matchy',
          tabBarIcon: ({ focused }) => <TabIcon label="💬" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused }) => <TabIcon label="👤" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
