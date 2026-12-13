import {Routes, Route, BrowserRouter} from 'react-router-dom'
import Register from './pages/authentication/register'
import Login from './pages/authentication/login'
import Home from './pages/user/home'
import Explore from './pages/user/explore'
import CommodityDetails from './pages/user/commodity'
import Market from './pages/user/market'
import MarketDetails from './pages/user/marketdetails'
import Prices from './pages/user/prices'
import Dashboard from './pages/contributor/dashboard'
import MyReports from './pages/contributor/myreports'
import SubmitPrice from './pages/contributor/submitprice'
import ReportDetails from './pages/contributor/reportdetails';
import Profile from './pages/contributor/profile';
import AdminRoute from './pages/administrator/AdminRoute';
import AdminDashboard from './pages/administrator/pages/admindashboard';
import UserManagement from './pages/administrator/pages/usermanagement';
import CategoryManagement from './pages/administrator/pages/categorymanagement';
import CommodityManagement from './pages/administrator/pages/commoditymanagement';
import MarketManagement from './pages/administrator/pages/marketmanagement';
import PriceReportManagement from './pages/administrator/pages/pricereportmanagement';
import ReportImages from './pages/administrator/pages/reportimages';
import ReviewHistory from './pages/administrator/pages/reviewhistory';
import Notifications from './pages/administrator/pages/notifications';
import Analytics from './pages/administrator/pages/analytics';


function App() {
  return (

   <div>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/commodity/:id" element={<CommodityDetails />} />
        <Route path="/market" element={<Market />} />
        <Route path="/marketdetails/:id" element={<MarketDetails />} />
        <Route path="/prices" element={<Prices />} />
        <Route path="/contributor/dashboard" element={<Dashboard />} />
        <Route path="/contributor/my-reports" element={<MyReports />} />
        <Route path="/contributor/submit-price" element={<SubmitPrice />} />
        <Route path="/contributor/report-details/:id" element={<ReportDetails />} />
        <Route path="/contributor/profile" element={<Profile />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<UserManagement />} />
          <Route path="/admin/categories" element={<CategoryManagement />} />
          <Route path="/admin/commodities" element={<CommodityManagement />} />
          <Route path="/admin/markets" element={<MarketManagement />} />
          <Route path="/admin/price-reports" element={<PriceReportManagement />} />
          <Route path="/admin/report-images" element={<ReportImages />} />
          <Route path="/admin/reviews" element={<ReviewHistory />} />
          <Route path="/admin/notifications" element={<Notifications />} />
          <Route path="/admin/analytics" element={<Analytics />} />
        </Route>
      
      
      
      
      
      
      </Routes>
    </BrowserRouter>

     </div>
  );
}
export default App
