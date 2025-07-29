#!/bin/bash

# This script will fix common TypeScript to JavaScript conversion issues
# in all .jsx files in the ui-components directory

find "c:/Users/hemna/OneDrive/Pictures/awscloud/src/components/ui-components" -name "*.jsx" -type f | while read file; do
    echo "Processing: $file"
    
    # Remove TypeScript generic types from React.forwardRef
    sed -i 's/React\.forwardRef<[^>]*>/React.forwardRef/g' "$file"
    
    # Remove TypeScript types from function parameters
    sed -i 's/: React\.[A-Za-z]*<[^>]*>//g' "$file"
    sed -i 's/: React\.[A-Za-z]*//g' "$file"
    
    # Remove interface declarations
    sed -i '/^export interface/,/^}/d' "$file"
    sed -i '/^interface/,/^}/d' "$file"
    
    # Remove type annotations from parameters
    sed -i 's/([^)]*): [A-Za-z<>]* =>/() =>/g' "$file"
    
    # Fix import paths to use relative paths instead of @/
    sed -i 's|from "@/|from "../../../|g' "$file"
    
done

echo "TypeScript to JavaScript conversion completed!"
