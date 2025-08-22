"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Loader2, Sparkles } from "lucide-react"

interface RequirementInputProps {
  value: string
  onChange: (value: string) => void
  onAnalyze: () => void
  isAnalyzing: boolean
}

export function RequirementInput({ value, onChange, onAnalyze, isAnalyzing }: RequirementInputProps) {
  const [charCount, setCharCount] = useState(0)

  const handleChange = (newValue: string) => {
    onChange(newValue)
    setCharCount(newValue.length)
  }

  const isValid = value.trim().length >= 10 && value.trim().length <= 2000

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Requirement Input
        </CardTitle>
        <CardDescription>
          Paste your plain-text feature requirement. Be as detailed as possible for better analysis.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            placeholder="Example: Add OAuth login with Google and GitHub. Users should be able to sign in securely and be redirected to their dashboard. Include proper error handling for failed authentication attempts."
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            className="min-h-[120px] resize-none"
            disabled={isAnalyzing}
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              {charCount < 10 && charCount > 0 && <Badge variant="destructive">Too short</Badge>}
              {charCount > 2000 && <Badge variant="destructive">Too long</Badge>}
              {isValid && <Badge variant="secondary">Ready to analyze</Badge>}
            </div>
            <span>{charCount}/2000</span>
          </div>
        </div>

        <Button onClick={onAnalyze} disabled={!isValid || isAnalyzing} className="w-full" size="lg">
          {isAnalyzing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analyzing Requirement...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Analyze Requirement
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
