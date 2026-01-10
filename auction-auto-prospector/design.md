# prompt-enhancer

## Overview

Current service output can be enhanced by improving the prompt, we need a interface to request changes that will go through a GenAI pipeline that will suggest chages to be made.

## Requirement

- User should be able to see the current service prompt
- User should be able to input a change suggestion to improve the prompt
- App will suggest changes based on user input in git commit format
- User should be able to approve or decline the change
- User should be able to save the changes, which will create a new prompt version
- User should be able to rollback prompt version from a list of versions

## Change Request Flow

1. User will input request on text area
2. User confirms the request
3. Request goes through Amazon bedrock GenAi pipeline and returns json formatted git style suggestions (with lines changed added and deleted)
4. Suggestions are rendered independetly to user in card format
5. User can approve or decline suggestions
6. User saves the changes, new version is created

## Rollback version flow

1. User selects version from version list
2. Version diff is shown comparing with current
3. User selects to confirm rollback
4. New version with old changes is created
