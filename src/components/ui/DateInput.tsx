import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import {
  formatDateISO,
  formatDatePolish,
  getDefaultBirthDate,
  getMaxBirthDate,
  getMinBirthDate,
  parseISODate,
} from '@/src/lib/utils';

type DateInputProps = {
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
  error?: string;
  placeholder?: string;
};

export function DateInput({ label, value, onChange, error, placeholder = 'DD-MM-RRRR' }: DateInputProps) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerDate = value ? parseISODate(value) : getDefaultBirthDate();

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) {
      return;
    }
    onChange(formatDateISO(selectedDate));
  };

  const openPicker = () => setShowPicker(true);

  return (
    <View className="mb-4">
      {label ? <Text className="text-beer-200 mb-2 font-medium">{label}</Text> : null}
      <Pressable
        onPress={openPicker}
        className={`flex-row items-center bg-night-800 border rounded-xl px-4 py-3 ${
          error ? 'border-red-500/60' : 'border-beer-800/40'
        }`}
      >
        <Text className={`flex-1 text-base ${value ? 'text-beer-50' : 'text-beer-800'}`}>
          {value ? formatDatePolish(value) : placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={22} color="#c9a227" />
      </Pressable>
      {error ? <Text className="text-red-400 text-sm mt-1">{error}</Text> : null}

      {showPicker && Platform.OS === 'ios' ? (
        <View className="mt-2 bg-night-800 rounded-xl overflow-hidden border border-beer-800/40">
          <DateTimePicker
            value={pickerDate}
            mode="date"
            display="inline"
            locale="pl-PL"
            minimumDate={getMinBirthDate()}
            maximumDate={getMaxBirthDate()}
            onChange={handleChange}
          />
          <Pressable onPress={() => setShowPicker(false)} className="py-3 items-center border-t border-beer-800/40">
            <Text className="text-beer-400 font-semibold">Gotowe</Text>
          </Pressable>
        </View>
      ) : null}

      {showPicker && Platform.OS === 'android' ? (
        <DateTimePicker
          value={pickerDate}
          mode="date"
          display="calendar"
          locale="pl-PL"
          minimumDate={getMinBirthDate()}
          maximumDate={getMaxBirthDate()}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
}
