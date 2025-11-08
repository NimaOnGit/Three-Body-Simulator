import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Three Body Simulator',
  description: 'Three body simulator using next, three.js and tailwind'
}

export default function RootLayout ({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang='en'>
      <body className={`antialiased`}>{children}</body>
    </html>
  )
}
