import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import OnboardingPage from '../pages/Onboarding/OnboardingPage'

vi.mock('../api/client', () => ({
  onboardingApi: {
    status: vi.fn().mockResolvedValue({ complete: false, profile: null }),
    complete: vi.fn().mockResolvedValue({ profile: {}, recipes: [] }),
  },
  profileApi: { get: vi.fn(), update: vi.fn() },
  recipesApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    generate: vi.fn(),
    feedback: vi.fn(),
  },
  suggestionsApi: { get: vi.fn() },
  planningApi: {
    week: vi.fn(),
    commit: vi.fn(),
    updateStatus: vi.fn(),
    shuffle: vi.fn(),
  },
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

function wrap(component: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{component}</MemoryRouter>
    </QueryClientProvider>
  )
}

describe('OnboardingPage', () => {
  it('renders welcome step with name input', () => {
    wrap(<OnboardingPage />)
    expect(screen.getByText(/welcome/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/e\.g\. arjun/i)).toBeInTheDocument()
  })

  it('continue button is disabled when name is empty', () => {
    wrap(<OnboardingPage />)
    const btn = screen.getByRole('button', { name: /continue/i })
    expect(btn).toBeDisabled()
  })

  it('advances to dietary step when name is entered and continue clicked', async () => {
    const user = userEvent.setup()
    wrap(<OnboardingPage />)
    await user.type(screen.getByPlaceholderText(/e\.g\. arjun/i), 'Arjun')
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => expect(screen.getByText(/food preferences/i)).toBeInTheDocument())
  })

  it('dietary step toggles restriction chips', async () => {
    const user = userEvent.setup()
    wrap(<OnboardingPage />)
    // advance to step 2
    await user.type(screen.getByPlaceholderText(/e\.g\. arjun/i), 'Arjun')
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/food preferences/i))

    await user.click(screen.getByRole('button', { name: /^vegetarian$/i }))
    // Re-query after state update
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^vegetarian$/i }).className).toContain('bg-brand-500')
    )
    await user.click(screen.getByRole('button', { name: /^vegetarian$/i }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^vegetarian$/i }).className).not.toContain('bg-brand-500')
    )
  })

  it('time step shows sliders for all 3 meals', async () => {
    const user = userEvent.setup()
    wrap(<OnboardingPage />)
    await user.type(screen.getByPlaceholderText(/e\.g\. arjun/i), 'Arjun')
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/food preferences/i))
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/time in the kitchen/i))

    expect(screen.getByText(/breakfast/i)).toBeInTheDocument()
    expect(screen.getByText(/lunch/i)).toBeInTheDocument()
    expect(screen.getByText(/dinner/i)).toBeInTheDocument()
    expect(screen.getAllByRole('slider')).toHaveLength(3)
  })

  it('seed dishes step lets user add and remove dishes', async () => {
    const user = userEvent.setup()
    wrap(<OnboardingPage />)
    // advance through steps 0, 1, 2 → land on step 3
    await user.type(screen.getByPlaceholderText(/e\.g\. arjun/i), 'Arjun')
    // Step 0 → 1
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/food preferences/i))
    // Step 1 → 2
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/time in the kitchen/i))
    // Step 2 → 3
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await waitFor(() => screen.getByText(/dishes you love/i))

    const input = screen.getByPlaceholderText(/type a dish name/i)
    await user.type(input, 'Biryani')
    // Click the Plus button (add button)
    const addBtn = screen.getByRole('button', { name: '' })
    await user.click(addBtn)
    await waitFor(() => expect(screen.getByText('Biryani')).toBeInTheDocument())

    // Remove the tag by clicking the X inside the span
    const tag = screen.getByText('Biryani').closest('span')!
    const xBtn = tag.querySelector('button')!
    await user.click(xBtn)
    await waitFor(() => expect(screen.queryByText('Biryani')).not.toBeInTheDocument())
  })
})
