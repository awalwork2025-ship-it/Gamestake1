# Contributing Guidelines

## Development Workflow

1. Create a feature branch from `main`
2. Make your changes
3. Ensure all tests pass
4. Run linters: `npm run lint` in both backend and frontend
5. Submit a pull request

## Code Style

- Use TypeScript for all new code
- Follow existing code patterns
- Add comments for complex logic
- Keep functions small and focused
- Write meaningful commit messages

## Testing

- Write unit tests for new features
- Test payment flows in sandbox/test mode only
- Verify fraud detection logic works correctly

## Security

- Never commit secrets or API keys
- Use environment variables for all configuration
- Review security implications of new features
- Follow OWASP security guidelines
