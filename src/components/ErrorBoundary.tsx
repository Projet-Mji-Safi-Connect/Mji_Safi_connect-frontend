import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Paper, Title, Text, Code, Button, Stack, Container } from '@mantine/core';
import { IconAlertTriangle, IconRefresh } from '@tabler/icons-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <Container size="md" my={40}>
          <Paper p="xl" withBorder radius="md" shadow="md">
            <Stack gap="md">
              <IconAlertTriangle size={48} color="#e03131" />
              <Title order={3} c="red.8">
                Une erreur est survenue lors du rendu de l'interface
              </Title>
              <Text size="sm" c="dimmed">
                Le détail ci-dessous permet de diagnostiquer immédiatement le problème :
              </Text>
              <Code block color="red.1" c="red.9">
                {this.state.error?.toString()}
              </Code>
              {this.state.errorInfo && (
                <Code block style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {this.state.errorInfo.componentStack}
                </Code>
              )}
              <Button
                color="teal"
                leftSection={<IconRefresh size={16} />}
                onClick={() => {
                  localStorage.clear();
                  window.location.reload();
                }}
              >
                Réinitialiser la session et recharger
              </Button>
            </Stack>
          </Paper>
        </Container>
      );
    }

    return this.props.children;
  }
}
