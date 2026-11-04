import React, { useState } from 'react';
import {
  Paper,
  TextInput,
  PasswordInput,
  Button,
  Title,
  Text,
  Container,
  Group,
  Alert,
  Stack,
  ThemeIcon,
  Badge,
} from '@mantine/core';
import { IconRecycle, IconAlertCircle, IconSparkles } from '@tabler/icons-react';
import { useAuthStore } from '../store/useAuthStore';
import { validateEmail } from '../utils/validators';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useAuthStore((state) => state.login);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errMail = validateEmail(email);
    const errPwd = !password ? 'Le mot de passe est obligatoire.' : null;

    setEmailError(errMail);
    setPasswordError(errPwd);

    if (errMail || errPwd) {
      return;
    }

    setLoading(true);

    try {
      await login(email.trim(), password);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(
        typeof detail === 'string'
          ? detail
          : 'Identifiants incorrects ou serveur indisponible.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePreloadAdmin = () => {
    setEmail('admin@mjisafi-connect.org');
    setPassword('admin1234');
    setEmailError(null);
    setPasswordError(null);
    setError(null);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0d3b26 0%, #1b4332 50%, #2d6a4f 100%)',
        padding: 20,
      }}
    >
      <Container size={440} my={40}>
        <Paper radius="md" p="xl" withBorder shadow="xl" style={{ backgroundColor: 'rgba(255, 255, 255, 0.98)' }}>
          <Stack align="center" mb="lg">
            <ThemeIcon size={64} radius="xl" color="teal">
              <IconRecycle size={38} />
            </ThemeIcon>
            <Title order={2} ta="center" c="teal.9">
              Mji Safi Connect
            </Title>
            <Badge color="teal" variant="light" size="sm">
              Goma — Réseau de Collecte Optimisée IoT
            </Badge>
            <Text c="dimmed" size="xs" ta="center">
              Plateforme d'administration et de supervision du ramassage des déchets ménagers
            </Text>
          </Stack>

          {error && (
            <Alert
              icon={<IconAlertCircle size={16} />}
              title="Erreur de connexion"
              color="red"
              mb="md"
              radius="md"
            >
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack gap="md">
              <TextInput
                label="Adresse Email"
                placeholder="admin@mjisafi-connect.org"
                value={email}
                error={emailError}
                onChange={(e) => {
                  setEmail(e.currentTarget.value);
                  if (emailError) setEmailError(validateEmail(e.currentTarget.value));
                }}
                required
                radius="md"
              />

              <PasswordInput
                label="Mot de passe"
                placeholder="Votre mot de passe"
                value={password}
                error={passwordError}
                onChange={(e) => {
                  setPassword(e.currentTarget.value);
                  if (passwordError && e.currentTarget.value) setPasswordError(null);
                }}
                required
                radius="md"
              />

              <Button type="submit" fullWidth color="teal" loading={loading} radius="md" mt="xs">
                Se connecter au Dashboard
              </Button>

              <Group justify="center" mt="xs">
                <Button
                  variant="subtle"
                  size="xs"
                  color="gray"
                  leftSection={<IconSparkles size={14} />}
                  onClick={handlePreloadAdmin}
                >
                  Identifiants Administrateur Démo
                </Button>
              </Group>
            </Stack>
          </form>

          <Text size="xs" c="dimmed" ta="center" mt="xl">
            Projet de fin d'études — Faculté de Sciences et Technologies (ULPGL)
            <br />
            KASEREKA ONOTESE Guelor
          </Text>
        </Paper>
      </Container>
    </div>
  );
};

export default LoginPage;
