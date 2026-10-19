import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Screen } from '@/components/Screen';
import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/authStore';

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      setError(null);
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text className="mt-6 text-3xl font-black text-ink">Welcome back</Text>
      <Text className="mt-2 text-muted">Log in to sync runs and rewards.</Text>
      <View className="mt-8 gap-3">
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        {error ? <Text className="text-sm text-danger">{error}</Text> : null}
        <PrimaryButton label="Log in" onPress={onSubmit} loading={loading} />
        <PrimaryButton label="Back" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: 'none' | 'sentences';
}) {
  return (
    <View>
      <Text className="mb-2 text-xs font-semibold uppercase text-muted">{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        secureTextEntry={props.secureTextEntry}
        autoCapitalize={props.autoCapitalize}
        placeholderTextColor={colors.muted}
        className="rounded-2xl border border-border bg-surface px-4 py-3 text-ink"
        style={{ color: colors.ink }}
      />
    </View>
  );
}
