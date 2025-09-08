# BetterYield - Smart Rebalancer + Auto-List

A production-quality SPA for domain portfolio optimization on DomainFi (Doma). Features intelligent rebalancing, automated trading, and real-time market insights.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## 📋 Current Status

**✅ Implemented (Mock Mode)**
- 6 complete routes with professional UI/UX
- Portfolio tracking with allocation charts & PnL
- Market listings with advanced filters
- Smart rebalance optimizer with execution flow
- Orders management with CSV export
- Settings with localStorage persistence
- Live proof tray for real-time events
- Responsive design with dark theme

**🔄 Coming Next (Trae Integration)**
- Doma Subgraph integration for portfolio data
- Poll API for real-time price updates
- Orderbook SDK for trade execution

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React 18 + Vite + TypeScript
- **Styling**: TailwindCSS + shadcn/ui (custom variants)
- **State**: Zustand (sliced by domain)
- **Data**: TanStack Query (server state)
- **Charts**: Recharts (allocation pie + sparklines)

### Project Structure
```
src/
├── components/        # Reusable UI components
├── pages/            # Route-level components
├── store/            # Zustand state slices
├── hooks/            # React Query hooks + custom hooks
├── lib/              # Utilities & optimization logic
├── mocks/            # Mock data & generators
├── types/            # TypeScript definitions
└── assets/           # Images & static files
```

### State Management
- `useWalletSlice` - Connection state
- `useMarketSlice` - Filters & pagination
- `usePortfolioSlice` - Holdings & PnL
- `useRebalanceSlice` - Target weights & suggestions
- `useEventsSlice` - Live activity feed

## 🎯 Features

### Portfolio Dashboard
- Real-time allocation pie chart by TLD
- P&L tracking (realized/unrealized)
- Holdings table with estimated values
- Portfolio value sparkline

### Market Explorer
- Advanced filters (TLD, keyword, length, price)
- Real-time listings table
- "Add to Plan" for rebalance integration

### Smart Rebalancer
- Target weight sliders (com/ai/others)
- Constraint controls (max length, slippage)
- AI-powered sell/buy suggestions
- One-click auto-execution

### Order Management
- Tabs: Listings / Offers / Fills / Cancels
- Status tracking with explorer links
- CSV export functionality

### Live Events (Proof Tray)
- Real-time activity feed
- Unread notification badges
- Direct explorer links

## 🔧 Mock Data

All data is currently mocked via `VITE_USE_MOCKS=true`. Mock generators provide:
- ~10 portfolio holdings across TLDs
- ~30 market listings with filters
- Live event stream (new activity every 5-8s)
- Realistic price movements & PnL calculations

## 🔗 Integration Points (Ready for Trae)

### Doma Subgraph (`/lib/graphql.ts`)
```typescript
// Will replace mock hooks
fetchPortfolioData(address)
fetchMarketListings(filters) 
fetchUserActivities(address)
```

### Poll API (`/lib/poll.ts`)
```typescript
// Will enable live price updates
startPricePolling()
fetchLatestPrices(tokenIds)
subscribeToMarketEvents(callback)
```

### Orderbook SDK (`/lib/execution.ts`)
```typescript
// Will enable real trading
createListing(tokenId, price)
createOffer(tokenId, price) 
executeAutoList(orders)
executeAutoBid(orders)
```

## 🎨 Design System

Built with custom design tokens:
- **Colors**: Deep blue/purple web3 palette
- **Gradients**: Primary brand gradients
- **Shadows**: Glow effects with brand colors
- **Animations**: Smooth transitions + bounce effects

All styles use semantic tokens from `index.css` - no hardcoded colors in components.

## 📱 Routes

| Route | Description | Status |
|-------|-------------|---------|
| `/` | Landing page with problem/solution/features | ✅ Complete |
| `/portfolio` | Holdings, allocation, P&L tracking | ✅ Complete |
| `/market` | Listings with filters, add to rebalance | ✅ Complete |
| `/rebalance` | Target weights, suggestions, execution | ✅ Complete |
| `/orders` | Trading history with CSV export | ✅ Complete |
| `/settings` | Configuration & preferences | ✅ Complete |

## 🧪 Testing

The app includes comprehensive mock data for testing all features:
- Portfolio tracking works end-to-end
- Market filters modify table results
- Rebalance optimizer generates suggestions
- Live events appear in proof tray
- CSV export downloads visible data

## 🚢 Deployment

Ready for deployment with:
- Production-optimized Vite build
- Responsive design (mobile-first)
- Accessible UI components
- SEO-friendly structure

## 🔮 Next Steps

1. **Trae Integration**: Replace mock hooks with real API calls
2. **Advanced Features**: Add more TLD support, portfolio insights
3. **Performance**: Implement virtualization for large datasets
4. **Mobile App**: Consider React Native version

---

Built with ❤️ for the DomainFi ecosystem